import { describe, it, expect } from 'vitest';
import { calculateScannability } from '../utils/scannability';
import { defaultSettings } from '../types/qr';

describe('calculateScannability', () => {
  it('returns Excellent (100) for standard default settings', () => {
    const result = calculateScannability(defaultSettings);
    expect(result.score).toBe(100);
    expect(result.label).toBe('Excellent');
    expect(result.color).toBe('text-emerald-500');
    expect(result.issues).toHaveLength(0);
  });

  it('penalizes very low contrast colors', () => {
    const lowContrastSettings = {
      ...defaultSettings,
      dots_color: '#eeeeee',
      bg_color: '#ffffff',
    };
    const result = calculateScannability(lowContrastSettings);
    expect(result.score).toBeLessThan(70);
    expect(result.issues.some((i) => i.toLowerCase().includes('contrast'))).toBe(true);
  });

  it('handles short 3-character hex codes properly', () => {
    const result = calculateScannability({
      ...defaultSettings,
      dots_color: '#000',
      bg_color: '#fff',
    });
    expect(result.score).toBe(100);
    expect(result.label).toBe('Excellent');
  });

  it('penalizes complex/experimental dot styles', () => {
    const result = calculateScannability({
      ...defaultSettings,
      dots_style: 'network_nodes',
    });
    expect(result.score).toBeLessThan(100);
    expect(result.issues.some((i) => i.includes('network nodes'))).toBe(true);
  });

  it('penalizes risky dot styles like star or heart', () => {
    const result = calculateScannability({
      ...defaultSettings,
      dots_style: 'star',
    });
    expect(result.score).toBe(90);
    expect(result.issues.some((i) => i.includes('star'))).toBe(true);
  });

  it('penalizes complex eye frames and eyeballs', () => {
    const result = calculateScannability({
      ...defaultSettings,
      eye_frame_style: 'camera_lens',
      eyeball_style: 'heart',
    });
    expect(result.score).toBeLessThanOrEqual(80);
    expect(result.issues.length).toBeGreaterThanOrEqual(2);
  });

  it('penalizes logo with weak error correction L', () => {
    const result = calculateScannability({
      ...defaultSettings,
      preset_logo: 'WiFi',
      error_correction: 'L',
    });
    expect(result.score).toBeLessThan(80);
    expect(result.issues.some((i) => i.includes('Error Correction'))).toBe(true);
  });

  it('does not penalize logo when error correction is H', () => {
    const result = calculateScannability({
      ...defaultSettings,
      preset_logo: 'WiFi',
      error_correction: 'H',
    });
    expect(result.score).toBe(100);
    expect(result.issues).toHaveLength(0);
  });

  it('penalizes transparent background with an advisory issue', () => {
    const result = calculateScannability({
      ...defaultSettings,
      bg_transparent: true,
    });
    expect(result.score).toBe(95);
    expect(result.isTransparentBg).toBe(true);
    expect(result.contrastRatio).toBeNull();
    expect(result.issues.some((i) => i.includes('Transparent background enabled'))).toBe(true);
  });

  it('flags light-on-dark polarity even at high numeric contrast (21:1)', () => {
    const result = calculateScannability({
      ...defaultSettings,
      dots_color: '#ffffff',
      bg_color: '#000000',
    });
    expect(result.contrastRatio).toBe(21);
    expect(result.isInvertedPolarity).toBe(true);
    expect(result.score).toBeLessThan(90);
    expect(result.issues.some((i) => i.toLowerCase().includes('light-on-dark'))).toBe(true);
  });

  it('emits an explicit warning in the 3.5-4.49:1 contrast band and checks eye/gradient pairs', () => {
    // #808080 on #ffffff is ~3.9:1 (inside 3.5-4.49 warning band)
    const bandResult = calculateScannability({
      ...defaultSettings,
      dots_color: '#808080',
      eye_color: '#808080',
      eyeball_color: '#808080',
      bg_color: '#ffffff',
    });
    expect(bandResult.contrastRatio).toBeGreaterThanOrEqual(3.5);
    expect(bandResult.contrastRatio).toBeLessThan(4.5);
    expect(bandResult.issues.some((i) => i.includes('4.5:1'))).toBe(true);

    // Unlinked low-contrast corner eye fails overall contrast even with black dots
    const cornerResult = calculateScannability({
      ...defaultSettings,
      link_eyes: false,
      eye_color_tr: '#f4f4f4',
    });
    expect(cornerResult.contrastRatio).toBeLessThan(2.5);
    expect(cornerResult.score).toBeLessThan(70);
  });
});
