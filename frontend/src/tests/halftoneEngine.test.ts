import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  generateQRMatrix,
  classifyQRZones,
  ZONE_ALIGNMENT,
  ZONE_DATA,
  ZONE_FINDER,
  ZONE_TIMING_FORMAT,
} from '@/engines/clientQR/qrMatrix';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { HALFTONE_PRESETS, resolveHalftoneMaskPalette } from '@/engines/clientQR/halftone';
import { PRESET_LOGO_BRAND_COLORS, getPresetLogoSvgString } from '@/data/presetLogoSvgs';
import { LOGO_ITEMS } from '@/components/previews/SvgIcons';
import { defaultSettings, type QRSettings } from '@/types/qr';
import { calculateScannability } from '@/utils/scannability';
import en from '@/i18n/locales/en.json';
import es from '@/i18n/locales/es.json';
import de from '@/i18n/locales/de.json';
import pt from '@/i18n/locales/pt.json';
import tr from '@/i18n/locales/tr.json';

function createMockCanvas(w = 100, h = 100): HTMLCanvasElement {
  const calls: string[] = [];
  return {
    width: w,
    height: h,
    _calls: calls,
    getContext: () => ({
      fillRect: vi.fn((_x, _y, width, height) => calls.push(`fillRect:${width}x${height}`)),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      roundRect: vi.fn(),
      rect: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(() => calls.push('fill')),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      clip: vi.fn(),
      drawImage: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      measureText: (text: string) => ({ width: text.length * 10 }),
      fillText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      globalAlpha: 1,
    }),
    toDataURL: () => 'data:image/png;base64,mock',
    toBlob: (cb: any) => cb(new Blob(['mock'], { type: 'image/png' })),
  } as unknown as HTMLCanvasElement;
}

describe('Client Halftone QR Engine', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return createMockCanvas(300, 300);
      }
      return document.createElement(tagName);
    });
  });

  it('pads QR matrix up to minVersion and expands safely on long payloads', () => {
    const padded = generateQRMatrix('https://example.com', 'H', 5);
    expect(padded.modulesCount).toBe(37);
    expect(padded.modules.length).toBe(37);

    const longPayload = 'https://example.com/' + 'a'.repeat(400);
    const expanded = generateQRMatrix(longPayload, 'H', 2);
    expect(expanded.modulesCount).toBeGreaterThan(25);
  });

  it('classifies ISO finder, alignment, timing, and data zones accurately', () => {
    const zonesV1 = classifyQRZones(21);
    expect(zonesV1[0]).toBe(ZONE_FINDER);
    expect(zonesV1[6 * 21 + 10]).toBe(ZONE_TIMING_FORMAT);
    expect(zonesV1[12 * 21 + 12]).toBe(ZONE_DATA);
    expect(Array.from(zonesV1).filter((z) => z === ZONE_ALIGNMENT).length).toBe(0);

    const zonesV5 = classifyQRZones(37);
    expect(zonesV5[30 * 37 + 30]).toBe(ZONE_ALIGNMENT);
    expect(Array.from(zonesV5).filter((z) => z === ZONE_ALIGNMENT).length).toBe(25);
  });

  it('maps halftone settings in buildCanvasQRConfig', () => {
    const settings: QRSettings = {
      ...defaultSettings,
      halftone_mode: 'mosaic',
      halftone_preset: 'wifi_waves',
      halftone_core_ratio: 0.44,
      halftone_pip_shape: 'rounded',
      halftone_adaptive: false,
      halftone_protect_alignment: true,
      halftone_min_version: 5,
      halftone_mosaic_gap: 0.08,
    };
    const cfg = buildCanvasQRConfig(settings);
    expect(cfg.halftoneMode).toBe('mosaic');
    expect(cfg.halftonePreset).toBe('wifi_waves');
    expect(cfg.halftoneCoreRatio).toBe(0.44);
    expect(cfg.halftonePipShape).toBe('rounded');
    expect(cfg.halftoneAdaptive).toBe(false);
    expect(cfg.halftoneProtectAlignment).toBe(true);
    expect(cfg.halftoneMinVersion).toBe(5);
    expect(cfg.halftoneMosaicGap).toBe(0.08);
  });

  it('renders all procedural halftone presets in smooth and mosaic modes without errors', () => {
    for (const preset of HALFTONE_PRESETS) {
      if (preset === 'none') continue;
      for (const mode of ['smooth', 'mosaic'] as const) {
        const cfg = buildCanvasQRConfig({
          ...defaultSettings,
          halftone_mode: mode,
          halftone_preset: preset,
          halftone_min_version: 4,
        });
        const res = renderQRToCanvas(cfg);
        expect(res.modulesCount).toBe(33);
        expect(res.canvas).toBeDefined();
      }
    }
  });

  it('penalizes risky halftone settings in calculateScannability', () => {
    const weakEc = calculateScannability({
      ...defaultSettings,
      halftone_mode: 'smooth',
      halftone_preset: 'wifi_waves',
      error_correction: 'L',
    });
    expect(weakEc.score).toBeLessThanOrEqual(70);
    expect(weakEc.issues.some((i) => i.includes('Error Correction'))).toBe(true);

    const lowCoreNoAlign = calculateScannability({
      ...defaultSettings,
      halftone_mode: 'mosaic',
      halftone_preset: 'map_pin',
      halftone_core_ratio: 0.28,
      halftone_protect_alignment: false,
      error_correction: 'H',
    });
    expect(lowCoreNoAlign.score).toBeLessThan(80);
    expect(lowCoreNoAlign.issues.length).toBeGreaterThanOrEqual(2);
  });

  it('provides full studio.halftone i18n parity across all 5 locales', () => {
    const baseKeys = Object.keys((en as any).studio.halftone);
    expect(baseKeys.length).toBeGreaterThan(20);
    const locales = { en, es, de, pt, tr };
    for (const [code, dict] of Object.entries(locales)) {
      const ht = (dict as any).studio?.halftone;
      expect(ht, `${code} missing studio.halftone`).toBeDefined();
      for (const k of baseKeys) {
        expect(typeof ht[k], `${code}.studio.halftone.${k} invalid`).toBe('string');
        expect(ht[k].trim().length, `${code}.studio.halftone.${k} empty`).toBeGreaterThan(0);
      }
      expect(ht.verifyPass).toContain('{pct}');
      expect(ht.verifyAutoTuned).toContain('{pct}');
    }
  });

  it('supports SVG lookup for every preset logo item including Vimeo', () => {
    const iconIds = LOGO_ITEMS.filter((item) => item.id !== 'None').map((item) => item.id);
    expect(iconIds.length).toBeGreaterThanOrEqual(45);
    for (const id of iconIds) {
      expect(PRESET_LOGO_BRAND_COLORS[id], `Missing brand color for ${id}`).toBeDefined();
      const svg = getPresetLogoSvgString(id, '#e11d48', '#111827', '#e11d48');
      expect(svg, `Missing SVG string for ${id}`).toContain('<svg');
    }
  });

  it('maps and renders halftone monogram masks and scannability checks cleanly', () => {
    const monoSettings: QRSettings = {
      ...defaultSettings,
      halftone_mode: 'none',
      halftone_mask_type: 'monogram',
      halftone_monogram_text: 'QR',
      halftone_monogram_font: 'Playfair Display (Elegant)',
      halftone_mask_style: 'bold_badge',
      halftone_mask_color_mode: 'custom',
      halftone_mask_color: '#4338ca',
      halftone_min_version: 4,
    };
    const cfg = buildCanvasQRConfig(monoSettings);
    expect(cfg.halftoneMaskType).toBe('monogram');
    expect(cfg.halftoneMonogramText).toBe('QR');
    expect(cfg.halftoneMonogramFont).toBe('Playfair Display (Elegant)');
    expect(cfg.halftoneMaskStyle).toBe('bold_badge');

    const res = renderQRToCanvas(cfg);
    expect(res.modulesCount).toBe(33);
    expect(res.canvas).toBeDefined();

    const weakMono = calculateScannability({ ...monoSettings, error_correction: 'L' });
    expect(weakMono.score).toBeLessThanOrEqual(70);
  });

  it('renders all 7 halftone mask backdrop styles including contour_echo, sticker_pop, silhouette_glow, and etched_aura across monogram and logo configs', () => {
    const styles = [
      'soft_card',
      'bold_badge',
      'clean_glyph',
      'contour_echo',
      'sticker_pop',
      'silhouette_glow',
      'etched_aura',
    ] as const;
    for (const style of styles) {
      for (const mode of ['smooth', 'mosaic'] as const) {
        const cfg = buildCanvasQRConfig({
          ...defaultSettings,
          halftone_mode: mode,
          halftone_mask_type: 'monogram',
          halftone_monogram_text: 'QR',
          halftone_monogram_font: 'Playfair Display (Elegant)',
          halftone_mask_style: style,
          halftone_mask_color_mode: 'custom',
          halftone_mask_color: '#4338ca',
          halftone_min_version: 5,
        });
        expect(cfg.halftoneMaskStyle).toBe(style);
        const res = renderQRToCanvas(cfg);
        expect(res.modulesCount).toBe(37);
        expect(res.canvas).toBeDefined();
      }
    }
  });

  it('supports new presets, 4 new art rendering styles, emblem clarity, bleed, and new pip shapes', () => {
    expect(HALFTONE_PRESETS).toContain('vinyl_groove');
    expect(HALFTONE_PRESETS).toContain('botanical_mist');

    const newModes = ['variable_dots', 'liquid_fluid', 'glass_mosaic', 'duotone_etch'] as const;
    const newShapes = ['diamond', 'plus'] as const;

    for (const mode of newModes) {
      for (const pipShape of newShapes) {
        const cfg = buildCanvasQRConfig({
          ...defaultSettings,
          halftone_mode: mode,
          halftone_preset: mode === 'glass_mosaic' ? 'botanical_mist' : 'vinyl_groove',
          halftone_pip_shape: pipShape,
          halftone_emblem_clarity: mode === 'glass_mosaic' ? 'clean_cutout' : 'soft_ghost',
          halftone_bleed_quiet_zone: true,
          halftone_art_blur: 1.5,
          halftone_art_contrast: 120,
          halftone_vignette: 35,
          halftone_min_version: 5,
        });
        expect(cfg.halftoneMode).toBe(mode);
        expect(cfg.halftonePipShape).toBe(pipShape);
        expect(cfg.halftoneBleedQuietZone).toBe(true);
        expect(cfg.halftoneArtBlur).toBe(1.5);
        expect(cfg.halftoneArtContrast).toBe(120);
        expect(cfg.halftoneVignette).toBe(35);

        const res = renderQRToCanvas(cfg);
        expect(res.modulesCount).toBe(37);
        expect(res.canvas).toBeDefined();
      }
    }

    const cutoutMed = calculateScannability({
      ...defaultSettings,
      halftone_mode: 'smooth',
      halftone_preset: 'vinyl_groove',
      halftone_emblem_clarity: 'clean_cutout',
      halftone_bleed_quiet_zone: true,
      quiet_zone: 2,
      error_correction: 'M',
    });
    expect(cutoutMed.issues.some((i) => i.includes('cutout'))).toBe(true);
    expect(cutoutMed.issues.some((i) => i.includes('bleed'))).toBe(true);
  });

  it('enables quiet-zone bleed by default and scales logo & monogram mask glyphRatio cleanly', () => {
    expect(defaultSettings.halftone_bleed_quiet_zone).toBe(true);
    expect(defaultSettings.halftone_mask_scale).toBe(1.0);

    const defCfg = buildCanvasQRConfig({ ...defaultSettings, halftone_mode: 'smooth', halftone_preset: 'wifi_waves' });
    expect(defCfg.halftoneBleedQuietZone).toBe(true);
    expect(defCfg.halftoneMaskScale).toBe(1.0);

    const customCfg = buildCanvasQRConfig({
      ...defaultSettings,
      halftone_mode: 'smooth',
      halftone_mask_type: 'monogram',
      halftone_monogram_text: 'IG',
      halftone_bleed_quiet_zone: false,
      halftone_mask_scale: 0.65,
    });
    expect(customCfg.halftoneBleedQuietZone).toBe(false);
    expect(customCfg.halftoneMaskScale).toBe(0.65);

    const pSmall = resolveHalftoneMaskPalette({ maskType: 'logo', logoName: 'instagram', style: 'soft_card', maskScale: 0.55 });
    const pBase = resolveHalftoneMaskPalette({ maskType: 'logo', logoName: 'instagram', style: 'soft_card', maskScale: 1.0 });
    const pLarge = resolveHalftoneMaskPalette({ maskType: 'logo', logoName: 'instagram', style: 'soft_card', maskScale: 1.25 });
    expect(pSmall.glyphRatio).toBeLessThan(pBase.glyphRatio);
    expect(pLarge.glyphRatio).toBeGreaterThan(pBase.glyphRatio);
    expect(renderQRToCanvas(customCfg).canvas).toBeDefined();
  });
});
