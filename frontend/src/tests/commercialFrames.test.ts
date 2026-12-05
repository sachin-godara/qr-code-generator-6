import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildGoogleReviewUrl } from '@/components/generator/forms/ContentForms';
import { COMMERCIAL_TEXT_STYLES } from '@/engines/clientQR/commercialFrames';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { t } from '@/i18n/utils';
import { defaultSettings } from '@/types/qr';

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

describe('Commercial Conversion Pack (Frames, Review Link & i18n)', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return createMockCanvas(400, 400);
      }
      return document.createElement(tagName);
    });
  });

  it('builds Google Review links cleanly from Place IDs or full URLs', () => {
    expect(buildGoogleReviewUrl('')).toBe('');
    expect(buildGoogleReviewUrl('ChIJN1t_tDeuEmsRUsoyG83frY4')).toBe(
      'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4'
    );
    expect(buildGoogleReviewUrl('placeid:ChIJAbc123')).toBe(
      'https://search.google.com/local/writereview?placeid=ChIJAbc123'
    );
    expect(buildGoogleReviewUrl('https://g.page/r/CdEfg123/review')).toBe(
      'https://g.page/r/CdEfg123/review'
    );
  });

  it('renders all 6 commercial frames on Canvas 2D including 4K scaling without errors', () => {
    expect(COMMERCIAL_TEXT_STYLES.size).toBe(6);

    for (const style of COMMERCIAL_TEXT_STYLES) {
      const cfg = buildCanvasQRConfig({
        ...defaultSettings,
        text_style: style,
        frame_text: 'REVIEW US',
        frame_color: '#78350f',
      });
      const res = renderQRToCanvas({ ...cfg, targetSize: 1024 });
      expect(res.canvas.width).toBeGreaterThan(0);
      expect(res.canvas.height).toBeGreaterThan(0);
    }

    const res4k = renderQRToCanvas({
      ...buildCanvasQRConfig({
        ...defaultSettings,
        text_style: 'sticky_note_taped',
        frame_text: '4K NOTE',
      }),
      targetSize: 4096,
      noStretching: true,
    });
    expect(Math.max(res4k.canvas.width, res4k.canvas.height)).toBe(4096);
  });

  it('translates Google Review and all 6 commercial frame keys across all 5 locales', () => {
    for (const loc of ['en', 'es', 'de', 'pt', 'tr'] as const) {
      expect(t(loc, 'studio.content.types.googleReview')).not.toBe('studio.content.types.googleReview');
      expect(t(loc, 'studio.forms.googleReview.inputLabel')).not.toBe('studio.forms.googleReview.inputLabel');
      expect(t(loc, 'studio.forms.googleReview.hint')).not.toBe('studio.forms.googleReview.hint');
      for (const style of COMMERCIAL_TEXT_STYLES) {
        const styleVal = t(loc, `studio.styleNames.${style}`);
        expect(styleVal).toBeTruthy();
        expect(styleVal).not.toBe(`studio.styleNames.${style}`);
      }
      expect(t(loc, 'studio.templateNames.Google Review 5 Stars')).not.toBe(
        'studio.templateNames.Google Review 5 Stars'
      );
    }
  });
});
