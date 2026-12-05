import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { SILHOUETTE_SPECS, silhouetteCellHash } from '@/engines/clientQR/silhouetteData';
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
      invert_colors: true,
    });
    expect(cfg.silhouetteStyle).toBe('thumbs_up');
    expect(cfg.silhouetteColorMode).toBe('custom');
    expect(cfg.silhouetteColor).toBe('#eeddcc');
    expect(cfg.silhouetteOutline).toBe(false);
    expect(cfg.silhouetteDensity).toBe(0.6);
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

  it('renders all 8 silhouettes plus floating_pill CTA and 4K scaling without errors', () => {
    const styles = Object.keys(SILHOUETTE_SPECS) as SilhouetteStyle[];
    expect(styles.length).toBe(8);

    for (const style of styles) {
      const cfg = buildCanvasQRConfig({
        ...defaultSettings,
        silhouette_style: style,
        dots_style: 'rounded',
        dots_color: '#2563eb',
        gradient_type: 'Diagonal (TL to BR)',
        dots_color_end: '#7c3aed',
        text_style: 'floating_pill',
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
        silhouette_style: 'coffee_cup',
        dots_style: 'circle',
      }),
      targetSize: 4096,
      noStretching: true,
    });
    expect(Math.max(res4k.canvas.width, res4k.canvas.height)).toBe(4096);
  });

  it('flags scannability warning when quiet_zone < 3 with an active silhouette', () => {
    const weak = calculateScannability({
      ...defaultSettings,
      silhouette_style: 'paw_print',
      quiet_zone: 1,
    });
    expect(weak.issues.some((m) => m.toLowerCase().includes('silhouette'))).toBe(true);
    expect(weak.score).toBeLessThan(100);

    const safe = calculateScannability({
      ...defaultSettings,
      silhouette_style: 'paw_print',
      quiet_zone: 4,
    });
    expect(safe.issues.some((m) => m.toLowerCase().includes('silhouette'))).toBe(false);
  });

  it('translates silhouette UI keys across all 5 locales without missing fallbacks', () => {
    for (const loc of ['en', 'es', 'de', 'pt', 'tr'] as const) {
      const title = t(loc, 'studio.silhouettes.sectionTitle');
      expect(title).toBeTruthy();
      expect(title).not.toBe('studio.silhouettes.sectionTitle');
      const thumbLabel = t(loc, 'studio.styleNames.thumbs_up');
      expect(thumbLabel).toBeTruthy();
      expect(thumbLabel).not.toBe('studio.styleNames.thumbs_up');
      const tmplLabel = t(loc, 'studio.templateNames.Thumbs Up Social Morph');
      expect(tmplLabel).toBeTruthy();
      expect(tmplLabel).not.toBe('studio.templateNames.Thumbs Up Social Morph');
    }
  });
});
