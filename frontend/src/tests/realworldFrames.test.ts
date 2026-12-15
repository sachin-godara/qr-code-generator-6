import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTextFrame } from '@/engines/clientQR/frameEngine';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import {
  REALWORLD_DEFAULT_CTAS,
  REALWORLD_FRAME_CATEGORIES,
  REALWORLD_TEXT_STYLES,
} from '@/engines/clientQR/frames/realworldFrames';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { TEXT_STYLES } from '@/data/options';
import { PRESET_TEMPLATES } from '@/data/templates';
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
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
  };
  return {
    width: w,
    height: h,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

describe('Real-World Frames Pack (All 46 Frames & Templates)', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return createMockCanvas(300, 300);
      }
      return document.createElement(tagName);
    });
  });

  it('registers all 46 styles in TEXT_STYLES, categories, and all 5 i18n locales', () => {
    expect(REALWORLD_TEXT_STYLES.size).toBe(46);
    for (const style of REALWORLD_TEXT_STYLES) {
      expect(TEXT_STYLES).toContain(style);
      expect(REALWORLD_DEFAULT_CTAS[style]).toBeTruthy();
      expect(REALWORLD_FRAME_CATEGORIES[style]).toBeTruthy();
      for (const locale of ['en', 'es', 'de', 'pt', 'tr'] as const) {
        const label = t(locale, `studio.styleNames.${style}`);
        expect(label).not.toBe(`studio.styleNames.${style}`);
        expect(label.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('localizes all 16 curated Real-World PRESET_TEMPLATES across all 5 locales', () => {
    const rwTemplates = PRESET_TEMPLATES.filter((tpl) =>
      REALWORLD_TEXT_STYLES.has(tpl.settings.text_style || '')
    );
    expect(rwTemplates.length).toBeGreaterThanOrEqual(16);
    for (const tpl of rwTemplates) {
      for (const locale of ['en', 'es', 'de', 'pt', 'tr'] as const) {
        const tName = t(locale, `studio.templateNames.${tpl.name}`);
        expect(tName).not.toBe(`studio.templateNames.${tpl.name}`);
      }
    }
  });

  it('renders every one of the 46 Real-World frames cleanly via applyTextFrame', () => {
    const base = createMockCanvas(300, 300);
    for (const style of REALWORLD_TEXT_STYLES) {
      const sublabel = t('en', `studio.frames.sublabels.${style}`, {}, '');
      const cfg = buildCanvasQRConfig({
        ...defaultSettings,
        text_style: style,
        frame_color: '#2563eb',
        frame_text: REALWORLD_DEFAULT_CTAS[style],
        frame_sublabel: sublabel.includes('studio.frames.sublabels') ? '' : sublabel,
      });
      const out = applyTextFrame(base as any, cfg);
      expect(out).toBeTruthy();
      expect(out.width).toBeGreaterThanOrEqual(base.width);
      expect(out.height).toBeGreaterThanOrEqual(base.height);
    }
  });

  it('preserves shape aspect ratio across 240px, 1024px, and 4096px targetSize on Canvas 2D without double-scaling', () => {
    const sampleStyles = [
      'pay_here_stand',
      'bar_coaster_ring',
      'hotel_door_hanger',
      'event_wristband',
      'perforated_tear_tab',
      'dual_tone_cradle',
    ];
    for (const style of sampleStyles) {
      const baseCfg = buildCanvasQRConfig({
        ...defaultSettings,
        text_style: style,
        frame_color: '#2563eb',
        frame_text: REALWORLD_DEFAULT_CTAS[style],
        frame_padding: 30,
        frame_radius: 25,
        frame_text_size: 60,
      });
      const baseRes = renderQRToCanvas(baseCfg).canvas;
      const baseAspect = baseRes.height / baseRes.width;

      for (const targetSize of [240, 480, 1024, 4096]) {
        for (const noStretching of [true, false]) {
          const hiRes = renderQRToCanvas({ ...baseCfg, targetSize, noStretching }).canvas;
          expect(Math.max(hiRes.width, hiRes.height)).toBe(targetSize);
          const hiAspect = hiRes.height / hiRes.width;
          const drift = Math.abs(hiAspect - baseAspect) / baseAspect;
          const limit = targetSize < 400 && noStretching ? 0.05 : 0.025;
          expect(
            drift,
            `${style} target=${targetSize} noStretch=${noStretching} base=${baseRes.width}x${baseRes.height} hi=${hiRes.width}x${hiRes.height}`
          ).toBeLessThan(limit);
        }
      }
    }
  });

  it('validates all 13 Batch 3 signage & packaging frames across resolutions and vector primitives on Canvas 2D', () => {
    const batch3Styles = Object.entries(REALWORLD_FRAME_CATEGORIES)
      .filter(([, cat]) => cat === 'signage' || cat === 'packaging')
      .map(([style]) => style);
    expect(batch3Styles).toHaveLength(13);

    for (const style of batch3Styles) {
      const baseCfg = buildCanvasQRConfig({
        ...defaultSettings,
        text_style: style,
        frame_color: '#2563eb',
        frame_text: REALWORLD_DEFAULT_CTAS[style],
        frame_sublabel: t('de', `studio.frames.sublabels.${style}`, {}, ''),
        frame_padding: 25,
        frame_radius: 50,
        frame_text_size: 48,
      });
      const baseRes = renderQRToCanvas(baseCfg).canvas;
      const baseAspect = baseRes.height / baseRes.width;

      for (const targetSize of [240, 1024, 4096]) {
        for (const noStretching of [true, false]) {
          const hiRes = renderQRToCanvas({ ...baseCfg, targetSize, noStretching }).canvas;
          expect(Math.max(hiRes.width, hiRes.height)).toBe(targetSize);
          const hiAspect = hiRes.height / hiRes.width;
          const drift = Math.abs(hiAspect - baseAspect) / baseAspect;
          const limit = targetSize < 400 ? 0.05 : 0.025;
          expect(drift, `Batch 3 ${style} target=${targetSize} noStretch=${noStretching}`).toBeLessThan(limit);
        }
      }
    }
  }, 15000);

  it('maintains shape proportions across ALL 46 Real-World frames on Canvas 2D (boxSize, targetSize, short & long URLs)', () => {
    for (const style of REALWORLD_TEXT_STYLES) {
      const baseCfg = buildCanvasQRConfig({
        ...defaultSettings,
        text_style: style,
        frame_color: '#2563eb',
        frame_text: REALWORLD_DEFAULT_CTAS[style],
      });
      const baseRes = renderQRToCanvas(baseCfg).canvas;
      const baseAspect = baseRes.height / baseRes.width;

      for (const override of [
        { boxSize: 5 },
        { boxSize: 20 },
        { data: 'https://example.com/' + 'a'.repeat(180) },
        { targetSize: 512, noStretching: true },
        { targetSize: 1024, noStretching: false },
      ]) {
        const res = renderQRToCanvas({ ...baseCfg, ...override }).canvas;
        const ar = res.height / res.width;
        const drift = Math.abs(ar - baseAspect) / baseAspect;
        expect(drift, `${style} override=${JSON.stringify(override)}`).toBeLessThan(0.05);
      }
    }
  }, 30000);
});
