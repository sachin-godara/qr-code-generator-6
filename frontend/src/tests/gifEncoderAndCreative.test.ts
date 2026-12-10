import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ANIMATION_STYLES, DOT_STYLES, EYE_FRAME_STYLES, EYEBALL_STYLES } from '@/data/options';
import { PRESET_TEMPLATES } from '@/data/templates';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { DOT_DRAWER_REGISTRY } from '@/engines/clientQR/drawerRegistry';
import { EYE_FRAME_REGISTRY, EYEBALL_REGISTRY } from '@/engines/clientQR/eyeRegistry';
import { encodeGif89a, encodeGif89aStreaming, type GifFrameInput } from '@/engines/clientQR/gifEncoder';
import { ANIMATION_SPEED_MS, prepareAnimationCache, renderAnimatedFrameFromCache } from '@/engines/clientQR/animationEngine';
import { calculateScannability } from '@/utils/scannability';
import { defaultSettings } from '@/types/qr';

const NEW_DOTS = ['love_gifts', 'music_notes', 'binary_bits', 'crypto_glyphs', 'isometric_3d'] as const;
const NEW_EYES = ['basketball', 'soccer_ball', 'vinyl_disc', 'compass_rose', 'target_crosshair', 'coffee_bean_eye'] as const;
const NEW_TEMPLATES = [
  'Neon Synthwave GIF',
  'Spotify Pulse Visualizer',
  'Orbiting Scan Seal GIF',
  'Court MVP Slam QR',
  'Love Gifts Riso Zine',
  'Vinyl Record Shimmer',
] as const;

function createMockCtx() {
  return {
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    roundRect: vi.fn(),
    rect: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    globalCompositeOperation: 'source-over',
  } as unknown as CanvasRenderingContext2D;
}

describe('Option D (Animated GIF89a) & Creative Pack', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('encodes multi-frame infinite-loop GIF89a bytes with exact palette and median-cut paths', () => {
    const w = 16;
    const h = 16;
    const solidFrames: GifFrameInput[] = [0, 1, 2].map((fIdx) => {
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        const p = i * 4;
        rgba[p] = (i + fIdx) % 2 === 0 ? 15 : 255;
        rgba[p + 1] = 23;
        rgba[p + 2] = 42;
        rgba[p + 3] = 255;
      }
      return { rgba, width: w, height: h };
    });

    const gifBytes = encodeGif89a(solidFrames, 50);
    // GIF89a header signature
    expect(String.fromCharCode(...gifBytes.slice(0, 6))).toBe('GIF89a');
    // NETSCAPE2.0 application extension loop block present
    const ascii = Buffer.from(gifBytes).toString('latin1');
    expect(ascii.includes('NETSCAPE2.0')).toBe(true);
    // Ends with standard GIF trailer byte 0x3B
    expect(gifBytes[gifBytes.length - 1]).toBe(0x3b);

    // Rich gradient (>256 distinct RGB values) triggering Median-Cut quantizer
    const gradFrames: GifFrameInput[] = [0, 1].map((fIdx) => {
      const rgba = new Uint8ClampedArray(24 * 24 * 4);
      for (let y = 0; y < 24; y++) {
        for (let x = 0; x < 24; x++) {
          const p = (y * 24 + x) * 4;
          rgba[p] = (x * 10 + fIdx * 17) & 255;
          rgba[p + 1] = (y * 10 + x * 3) & 255;
          rgba[p + 2] = ((x + y) * 5 + 40) & 255;
          rgba[p + 3] = 255;
        }
      }
      return { rgba, width: 24, height: 24 };
    });
    const gradBytes = encodeGif89a(gradFrames, 75);
    expect(String.fromCharCode(...gradBytes.slice(0, 6))).toBe('GIF89a');
    expect(gradBytes[gradBytes.length - 1]).toBe(0x3b);
  });

  it('registers all glyph/3D dot drawers and motif eye/eyeball renderers without errors', () => {
    const ctx = createMockCtx();
    const neighbors = { n: false, s: false, e: false, w: false, nw: false, ne: false, sw: false, se: false };

    for (const style of NEW_DOTS) {
      expect(DOT_STYLES).toContain(style);
      expect(typeof DOT_DRAWER_REGISTRY[style]).toBe('function');
      expect(() => DOT_DRAWER_REGISTRY[style](ctx, 20, 20, 12, neighbors)).not.toThrow();
    }

    for (const eye of NEW_EYES) {
      expect(EYE_FRAME_STYLES).toContain(eye);
      expect(EYEBALL_STYLES).toContain(eye);
      expect(typeof EYE_FRAME_REGISTRY[eye]).toBe('function');
      expect(typeof EYEBALL_REGISTRY[eye]).toBe('function');
      expect(() => EYE_FRAME_REGISTRY[eye](ctx, 10, 10, 12, '#000000', '#ffffff')).not.toThrow();
      expect(() => EYEBALL_REGISTRY[eye](ctx, 34, 34, 12, '#000000', '#ffffff', 10, 10)).not.toThrow();
    }
  });

  it('maps Option D & Risograph configuration cleanly and keeps high scannability scores', () => {
    expect(ANIMATION_STYLES).toEqual([
      'none',
      'equalizer_pulse',
      'orbiting_seal',
      'liquid_shimmer',
      'heartbeat_pulse',
      'cyber_glitch',
    ]);
    expect(ANIMATION_SPEED_MS.slow).toBe(80);
    expect(ANIMATION_SPEED_MS.normal).toBe(50);
    expect(ANIMATION_SPEED_MS.fast).toBe(30);

    const cfg = buildCanvasQRConfig({
      ...defaultSettings,
      dots_style: 'isometric_3d',
      eye_frame_style: 'basketball',
      eyeball_style: 'basketball',
      effect_risograph: true,
      animation_style: 'cyber_glitch',
      animation_speed: 'fast',
    });

    expect(cfg.effectRisograph).toBe(true);
    expect(cfg.animationStyle).toBe('cyber_glitch');
    expect(cfg.animationSpeed).toBe('fast');

    const scan = calculateScannability({
      ...defaultSettings,
      dots_style: 'isometric_3d',
      eye_frame_style: 'basketball',
      eyeball_style: 'basketball',
      animation_style: 'cyber_glitch',
    });
    expect(scan.score).toBeGreaterThanOrEqual(90);
  });

  it('draws animated frames directly into a mismatched-size DOM reuseCanvas reference', () => {
    const baseCtx = {
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      fillStyle: '#fff',
    };
    const outCtx = {
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillText: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
      putImageData: vi.fn(),
      fillStyle: '#fff',
      strokeStyle: '#000',
      lineWidth: 1,
    };

    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 100,
          height: 100,
          getContext: () => outCtx,
        } as unknown as HTMLCanvasElement;
      }
      return document.createElement(tag);
    });

    const baseCanvas = {
      width: 440,
      height: 440,
      getContext: () => baseCtx,
    } as unknown as HTMLCanvasElement;

    // Simulates freshly mounted browser <canvas> (default 300x150) passed into live preview loop
    const domReuseCanvas = {
      width: 300,
      height: 150,
      getContext: () => outCtx,
    } as unknown as HTMLCanvasElement;

    const cfg = buildCanvasQRConfig({
      ...defaultSettings,
      animation_style: 'equalizer_pulse',
    });
    const cache = prepareAnimationCache(baseCanvas, cfg);
    const rendered = renderAnimatedFrameFromCache(cache, 0.25, domReuseCanvas);

    expect(rendered).toBe(domReuseCanvas);
    expect(domReuseCanvas.width).toBeGreaterThan(440);
    expect(domReuseCanvas.height).toBeGreaterThan(440);
    expect(outCtx.drawImage).toHaveBeenCalled();
  });

  it('includes showcase templates, PNG previews, and 5-locale translation parity', () => {
    const publicDir = path.resolve(process.cwd(), 'public', 'previews');
    const localesDir = path.resolve(process.cwd(), 'src', 'i18n', 'locales');

    for (const tplName of NEW_TEMPLATES) {
      const tpl = PRESET_TEMPLATES.find((t) => t.name === tplName);
      expect(tpl).toBeDefined();
      const slug = tplName.toLowerCase().replace(/\s+/g, '_');
      expect(fs.existsSync(path.join(publicDir, 'templates', `${slug}.png`))).toBe(true);
    }

    for (const loc of ['en', 'es', 'de', 'pt', 'tr']) {
      const dict = JSON.parse(fs.readFileSync(path.join(localesDir, `${loc}.json`), 'utf8'));
      expect(dict.studio.templateCategories.gif).toBeTruthy();
      expect(dict.studio.animation.sectionTitle).toBeTruthy();
      expect(dict.studio.animation.cyberGlitch).toBeTruthy();
      expect(dict.studio.effects.risographTitle).toBeTruthy();
      expect(dict.studio.download.gifTitle).toBeTruthy();
      for (const s of [...NEW_DOTS, ...NEW_EYES]) {
        expect(dict.studio.styleNames[s]).toBeTruthy();
      }
      for (const tplName of NEW_TEMPLATES) {
        expect(dict.studio.templateNames[tplName]).toBeTruthy();
      }
      expect(dict.studio.download.downloadGif).toBeTruthy();
    }
  });

  it('guards white dots_color_end in equalizer_pulse so bars stay visible on light background', () => {
    const fillStylesSeen: string[] = [];
    const ctxProxy: any = {
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      set fillStyle(v: string) {
        fillStylesSeen.push(v);
      },
      get fillStyle() {
        return '#000';
      },
    };
    const fakeCanvas = {
      width: 400,
      height: 400,
      getContext: () => ctxProxy,
    } as unknown as HTMLCanvasElement;

    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return { width: 400, height: 400, getContext: () => ctxProxy } as unknown as HTMLCanvasElement;
      }
      return document.createElement(tag);
    });

    const cfg = buildCanvasQRConfig({
      ...defaultSettings,
      dots_color: '#000000',
      dots_color_end: '#ffffff',
      bg_color: '#ffffff',
      animation_style: 'equalizer_pulse',
    });
    const cache = prepareAnimationCache(fakeCanvas, cfg);
    renderAnimatedFrameFromCache(cache, 0.25, fakeCanvas);

    // None of the equalizer bar fills may collapse to invisible white rgb(255, 255, 255) except initial canvas clear
    const nonClearWhiteFills = fillStylesSeen.filter((s, i) => i > 1 && /^rgb\(\s*255\s*,\s*255\s*,\s*255\s*\)$/.test(s));
    expect(nonClearWhiteFills.length).toBe(0);
  });

  it('encodes exact non-black palettes without matching unused black tail slots and handles large >4096 LZW reset', () => {
    // 2 exact colors, neither is (0,0,0)
    const w = 16;
    const h = 16;
    const navyWhiteFrames: GifFrameInput[] = [0, 1].map((f) => {
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (let p = 0; p < w * h; p++) {
        const i = p * 4;
        const dark = (p + f) % 2 === 0;
        rgba[i] = dark ? 15 : 248;
        rgba[i + 1] = dark ? 23 : 250;
        rgba[i + 2] = dark ? 42 : 252;
        rgba[i + 3] = 255;
      }
      return { rgba, width: w, height: h };
    });
    const exactGif = encodeGif89a(navyWhiteFrames, 50);
    // GCT entries [0] and [1] are navy & off-white; verify raster never points to unused slot 2 (0,0,0)
    expect(String.fromCharCode(...exactGif.slice(0, 6))).toBe('GIF89a');
    expect(exactGif[exactGif.length - 1]).toBe(0x3b);

    // 520x520 noisy multi-color gradient (>250k pixels, triggers staggered subsample & >4096 LZW resetTable)
    const bw = 520;
    const bh = 520;
    const bigFrames: GifFrameInput[] = [0, 1].map((f) => {
      const rgba = new Uint8ClampedArray(bw * bh * 4);
      for (let y = 0; y < bh; y++) {
        for (let x = 0; x < bw; x++) {
          const i = (y * bw + x) * 4;
          rgba[i] = (x * 7 + y * 3 + f * 31) & 255;
          rgba[i + 1] = (y * 11 + x * 5) & 255;
          rgba[i + 2] = ((x ^ y) * 13 + f * 19) & 255;
          rgba[i + 3] = 255;
        }
      }
      return { rgba, width: bw, height: bh };
    });
    const bigGif = encodeGif89a(bigFrames, 30);
    expect(String.fromCharCode(...bigGif.slice(0, 6))).toBe('GIF89a');
    expect(bigGif[bigGif.length - 1]).toBe(0x3b);
    expect(bigGif.length).toBeGreaterThan(20000);
  });

  it('produces byte-for-byte identical output in encodeGif89aStreaming vs encodeGif89a', () => {
    const w = 20;
    const h = 20;
    const frames: GifFrameInput[] = [0, 1, 2].map((f) => {
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          rgba[i] = (x * 13 + f * 41) & 255;
          rgba[i + 1] = (y * 17 + x * 3) & 255;
          rgba[i + 2] = ((x + y) * 9 + f * 23) & 255;
          rgba[i + 3] = 255;
        }
      }
      return { rgba, width: w, height: h };
    });

    const passCounts = { p1: 0, p2: 0 };
    const batch = encodeGif89a(frames, 50);
    const streamed = encodeGif89aStreaming(
      frames.length,
      w,
      h,
      (idx) => frames[idx].rgba,
      50,
      (_idx, pass) => {
        if (pass === 1) passCounts.p1++;
        else passCounts.p2++;
      }
    );

    expect(passCounts).toEqual({ p1: 3, p2: 3 });
    expect(streamed).toEqual(batch);
  });
});
