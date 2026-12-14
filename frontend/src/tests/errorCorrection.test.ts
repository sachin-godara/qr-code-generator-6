import { describe, it, expect } from 'vitest';
import { defaultSettings } from '@/types/qr';
import { generateQRMatrix, estimateNativeQRPixelSize } from '@/engines/clientQR/qrMatrix';
import {
  estimateLogoCodewordImpact,
  getRecommendedErrorCorrection,
} from '@/utils/errorCorrection';
import { calculateScannability } from '@/utils/scannability';

describe('Smart Error Correction & Overflow Guardrails', () => {
  it('recommends M for plain static codes and H for logo or halftone art', () => {
    expect(getRecommendedErrorCorrection(defaultSettings).recommended).toBe('M');
    expect(getRecommendedErrorCorrection({ ...defaultSettings, preset_logo: 'WiFi' }).recommended).toBe('H');
    expect(getRecommendedErrorCorrection({ ...defaultSettings, halftone_mode: 'smooth', halftone_preset: 'wifi_waves' }).recommended).toBe('H');
  });

  it('gracefully steps down EC from H when payload exceeds Version 40 H capacity (1,273 bytes)', () => {
    const longPayload = 'https://example.com/?p=' + 'a'.repeat(1450);
    const res = generateQRMatrix(longPayload, 'H');
    expect(res.modulesCount).toBeGreaterThanOrEqual(169);
    expect(res.wasSteppedDown).toBe(true);
    expect(res.effectiveEC).toBe('Q');

    const est = estimateNativeQRPixelSize(longPayload, 'H', 4, 10);
    expect(est.overflowed).toBe(false);
    expect(est.wasSteppedDown).toBe(true);
    expect(est.effectiveEC).toBe('Q');
  });

  it('flags oversized logo + clearance exceeding recovery capacity', () => {
    const oversized = {
      ...defaultSettings,
      preset_logo: 'WiFi',
      error_correction: 'M' as const,
      logo_size_ratio: 0.28,
      logo_clear_size: 2.0,
    };
    const impact = estimateLogoCodewordImpact(oversized, 29);
    expect(impact.estimatedCodewordLossPercent).toBeGreaterThan(15);

    const scan = calculateScannability(oversized);
    expect(scan.issueItems.some((i) => i.key === 'studio.scannability.logoExceedsEc')).toBe(true);
  });
});
