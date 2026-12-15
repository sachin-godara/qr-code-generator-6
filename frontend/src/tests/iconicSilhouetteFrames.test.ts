import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTextFrame } from '@/engines/clientQR/frameEngine';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import {
  ICONIC_50_TEXT_STYLES,
  ICONIC_DEFAULT_CTAS,
  ICONIC_LEGACY_ALIASES,
} from '@/engines/clientQR/frames/iconicSilhouetteFrames';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { TEXT_STYLES } from '@/data/options';
import { defaultSettings } from '@/types/qr';
import { t } from '@/i18n/utils';

function createMockCanvas(w = 300, h = 300): HTMLCanvasElement {
  const ctx: any = {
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
    globalCompositeOperation: 'source-over',
  };
  return {
    width: w,
    height: h,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

describe('Iconic 50 Silhouette Frames Pack', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return createMockCanvas(300, 300);
      }
      return document.createElement(tagName);
    });
  });

  it('registers all 50 iconic styles in TEXT_STYLES, previews, and all 5 i18n locales', () => {
    expect(ICONIC_50_TEXT_STYLES.size).toBe(50);
    const previewsDir = path.resolve(process.cwd(), 'public/previews/text_styles');

    for (const style of ICONIC_50_TEXT_STYLES) {
      expect(TEXT_STYLES).toContain(style);
      expect(ICONIC_DEFAULT_CTAS[style]).toBeTruthy();
      expect(fs.existsSync(path.join(previewsDir, `${style}.png`))).toBe(true);

      for (const locale of ['en', 'es', 'de', 'pt', 'tr'] as const) {
        const label = t(locale, `studio.styleNames.${style}`);
        expect(label).not.toBe(`studio.styleNames.${style}`);
        expect(label.trim().length).toBeGreaterThan(0);
      }
    }

    const catKeys = [
      'catAll',
      'catCulinary',
      'catTravel',
      'catFashion',
      'catMedia',
      'catTech',
      'catWellness',
      'catEditorial',
      'catClassic',
      'expandAll',
      'collapseStrip',
    ];
    for (const locale of ['en', 'es', 'de', 'pt', 'tr'] as const) {
      for (const k of catKeys) {
        const val = t(locale, `studio.frames.${k}`, { count: 50 });
        expect(val).not.toBe(`studio.frames.${k}`);
      }
    }
  });

  it('renders every iconic frame and legacy alias cleanly via applyTextFrame', () => {
    const base = createMockCanvas(300, 300);
    const allTargets = [
      ...ICONIC_50_TEXT_STYLES,
      ...Object.keys(ICONIC_LEGACY_ALIASES),
    ];

    for (const style of allTargets) {
      const cfg = buildCanvasQRConfig({
        ...defaultSettings,
        text_style: style,
        frame_color: '#2563eb',
        frame_text: ICONIC_DEFAULT_CTAS[style] || 'SCAN ME',
      });
      const out = applyTextFrame(base as any, cfg);
      expect(out).toBeTruthy();
      expect(out.width).toBeGreaterThanOrEqual(base.width);
      expect(out.height).toBeGreaterThanOrEqual(base.height);
    }
  });

  it('maintains consistent aspect ratio across high resolutions (400px to 4096px) without double-scaling', () => {
    const sampleStyles = [
      'lifted_cloche',
      'iced_drink_straw',
      'compass_medallion',
      'handheld_game_console',
      'highway_route_shield',
      'scalloped_ribbon_seal',
    ];

    for (const style of sampleStyles) {
      const baseCfg = buildCanvasQRConfig({
        ...defaultSettings,
        text_style: style,
        frame_color: '#2563eb',
        frame_text: ICONIC_DEFAULT_CTAS[style],
      });
      const baseRes = renderQRToCanvas({ ...baseCfg, targetSize: undefined });
      const baseAr = baseRes.canvas.height / baseRes.canvas.width;

      for (const targetSize of [512, 1024, 2048, 4096]) {
        const hiRes = renderQRToCanvas({ ...baseCfg, targetSize, noStretching: true });
        const hiAr = hiRes.canvas.height / hiRes.canvas.width;
        const drift = Math.abs(hiAr - baseAr) / baseAr;
        expect(drift).toBeLessThan(0.025);
        expect(Math.max(hiRes.canvas.width, hiRes.canvas.height)).toBeGreaterThanOrEqual(targetSize);
        expect(Math.max(hiRes.canvas.width, hiRes.canvas.height)).toBeLessThanOrEqual(targetSize * 1.05);
      }
    }
  });
});
