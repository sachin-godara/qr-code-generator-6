import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { SILHOUETTE_SPECS, silhouetteCellHash } from '@/engines/clientQR/silhouetteData';
import { SILHOUETTE_STYLES } from '@/data/options';
import { calculateScannability } from '@/utils/scannability';
import { defaultSettings, type SilhouetteStyle } from '@/types/qr';
import { t } from '@/i18n/utils';

function createMockCanvas(w = 100, h = 100): HTMLCanvasElement {
  return {
    width: w,
    height: h,
    getContext: () => ({
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      arcTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      ellipse: vi.fn(),
      rect: vi.fn(),
      roundRect: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      strokeRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      clip: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      drawImage: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      measureText: (text: string) => ({ width: text.length * 10 }),
      fillText: vi.fn(),
      strokeText: vi.fn(),
      setLineDash: vi.fn(),
      getLineDash: () => [],
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineJoin: 'miter',
      lineCap: 'butt',
      font: '',
      textAlign: '',
      textBaseline: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetY: 0,
    }),
    toDataURL: () => 'data:image/png;base64,mock',
    toBlob: (cb: any) => cb(new Blob(['mock'], { type: 'image/png' })),
  } as unknown as HTMLCanvasElement;
}

describe('Silhouette Camouflage Engine (Client parity & UI rules)', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return createMockCanvas(400, 400);
      }
      return document.createElement(tagName);
    });
  });

  it('maps silhouette fields and handles invert_colors in buildCanvasQRConfig', () => {
    const cfg = buildCanvasQRConfig({
      ...defaultSettings,
      silhouette_style: 'thumbs_up',
      silhouette_color_mode: 'custom',
      silhouette_color: '#112233',
      silhouette_outline: false,
      silhouette_density: 0.6,
      silhouette_surface: 'sticker',
      silhouette_faux_scale: 'bold',
      silhouette_outline_weight: 'thin',
      invert_colors: true,
    });
    expect(cfg.silhouetteStyle).toBe('thumbs_up');
    expect(cfg.silhouetteColorMode).toBe('custom');
    expect(cfg.silhouetteColor).toBe('#eeddcc');
    expect(cfg.silhouetteOutline).toBe(false);
    expect(cfg.silhouetteDensity).toBe(0.6);
    expect(cfg.silhouetteSurface).toBe('sticker');
    expect(cfg.silhouetteFauxScale).toBe('bold');
    expect(cfg.silhouetteOutlineWeight).toBe('thin');
  });

  it('produces deterministic spatial hashes in [0, 1)', () => {
    const h1 = silhouetteCellHash(4, -7);
    const h2 = silhouetteCellHash(4, -7);
    const h3 = silhouetteCellHash(5, -7);
    expect(h1).toBe(h2);
    expect(h1).toBeGreaterThanOrEqual(0);
    expect(h1).toBeLessThan(1);
    expect(h1).not.toBe(h3);
  });

  it('renders all 24 silhouettes plus surface modes, top_pill CTA and 4K scaling without errors', () => {
    const styles = Object.keys(SILHOUETTE_SPECS) as SilhouetteStyle[];
    expect(styles.length).toBe(24);
    expect(SILHOUETTE_STYLES.length).toBe(25);
    expect(SILHOUETTE_STYLES.slice(1)).toEqual(styles);

    for (const style of styles) {
      const cfg = buildCanvasQRConfig({
        ...defaultSettings,
        silhouette_style: style,
        silhouette_surface: 'tinted',
        silhouette_faux_scale: 'bold',
        silhouette_outline_weight: 'bold',
        dots_style: 'rounded',
        dots_color: '#2563eb',
        gradient_type: 'Diagonal (TL to BR)',
        dots_color_end: '#7c3aed',
        text_style: style === 'tshirt_tag' ? 'top_pill' : 'floating_pill',
        frame_text: 'SCAN ME',
        box_size: 10,
      });
      const res = renderQRToCanvas({ ...cfg, targetSize: 1024 });
      expect(res.canvas.width).toBeGreaterThan(0);
      expect(res.canvas.height).toBeGreaterThan(0);
    }

    const res4k = renderQRToCanvas({
      ...buildCanvasQRConfig({
        ...defaultSettings,
        silhouette_style: 'boba_cup',
        silhouette_surface: 'sticker',
        dots_style: 'circle',
      }),
      targetSize: 4096,
      noStretching: true,
    });
    expect(Math.max(res4k.canvas.width, res4k.canvas.height)).toBe(4096);
  });

  it('flags scannability warnings for weak quiet_zone, L error correction, dense fill, and faint custom tint', () => {
    const weakQz = calculateScannability({
      ...defaultSettings,
      silhouette_style: 'paw_print',
      quiet_zone: 1,
    });
    expect(weakQz.issues.some((m) => m.toLowerCase().includes('silhouette'))).toBe(true);
    expect(weakQz.score).toBeLessThan(100);

    const lowEc = calculateScannability({
      ...defaultSettings,
      silhouette_style: 'shield_badge',
      error_correction: 'L',
    });
    expect(lowEc.issues.some((m) => m.includes('Error Correction'))).toBe(true);

    const lowTint = calculateScannability({
      ...defaultSettings,
      silhouette_style: 'gift_box',
      silhouette_color_mode: 'custom',
      silhouette_color: '#f8fafc',
      bg_color: '#ffffff',
    });
    expect(lowTint.issues.some((m) => m.toLowerCase().includes('contrast'))).toBe(true);

    const safe = calculateScannability({
      ...defaultSettings,
      silhouette_style: 'paw_print',
      error_correction: 'H',
      quiet_zone: 4,
    });
    expect(safe.issues.some((m) => m.toLowerCase().includes('silhouette'))).toBe(false);
  });

  it('translates all 24 silhouette styles, new controls, and templates across all 5 locales', () => {
    const newUiKeys = [
      'studio.silhouettes.sectionTitle',
      'studio.silhouettes.catAll',
      'studio.silhouettes.surfaceMode',
      'studio.silhouettes.surfaceSticker',
      'studio.silhouettes.fauxScale',
      'studio.silhouettes.outlineWeight',
      'studio.frames.textStyleTitle',
    ];
    for (const loc of ['en', 'es', 'de', 'pt', 'tr'] as const) {
      for (const key of newUiKeys) {
        const val = t(loc, key);
        expect(val).toBeTruthy();
        expect(val).not.toBe(key);
      }
      for (const style of Object.keys(SILHOUETTE_SPECS)) {
        const styleLabel = t(loc, `studio.styleNames.${style}`);
        expect(styleLabel).toBeTruthy();
        expect(styleLabel).not.toBe(`studio.styleNames.${style}`);
      }
      for (const tplName of [
        'Thumbs Up Social Morph',
        'Open House Roof Morph',
        'Boba Milk Tea Morph',
        'Heart Morph Pulse GIF',
      ]) {
        const tplLabel = t(loc, `studio.templateNames.${tplName}`);
        expect(tplLabel).toBeTruthy();
        expect(tplLabel).not.toBe(`studio.templateNames.${tplName}`);
      }
    }
  });
});
