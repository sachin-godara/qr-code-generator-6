import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DOT_STYLES, EYE_FRAME_STYLES, EYEBALL_STYLES, getVisibleEyeStyles } from '@/data/options';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { DOT_DRAWER_REGISTRY } from '@/engines/clientQR/drawerRegistry';
import { EYE_FRAME_REGISTRY, EYEBALL_REGISTRY } from '@/engines/clientQR/eyeRegistry';
import type { CanvasQRConfig } from '@/engines/clientQR/types';


function getBaseConfig(overrides: Partial<CanvasQRConfig> = {}): CanvasQRConfig {
  return {
    data: 'https://example.com',
    errorCorrection: 'M',
    quietZone: 4,
    boxSize: 12,
    dotStyle: 'square',
    dotsColor: '#000000',
    dotsColorEnd: '#000000',
    gradientType: 'solid',
    bgColor: '#ffffff',
    bgTransparent: false,
    eyeFrameStyle: 'square',
    eyeColor: '#000000',
    eyeballStyle: 'square',
    eyeballColor: '#000000',
    logoSizeRatio: 0.18,
    logoCardShape: 'none',
    logoCardPadding: 10,
    logoBgColor: '#ffffff',
    canvasRadius: 0,
    outerBorderWidth: 0,
    outerBorderColor: '#000000',
    shadowEffect: 'none',
    shadowColor: '',
    ...overrides
  };
}

function createMockCanvas(w = 100, h = 100): HTMLCanvasElement {
  const canvas = {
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
  return canvas;
}

describe('Client QR Canvas Engine - Native High-Res & Aspect Ratio', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return createMockCanvas(300, 300);
      }
      return document.createElement(tagName);
    });
  });

  it('renders native high resolution without scaling down when targetSize is specified', () => {
    const config: CanvasQRConfig = {
      data: 'https://generatecustomqr.com',
      errorCorrection: 'H',
      quietZone: 4,
      boxSize: 12,
      dotStyle: 'rounded',
      dotsColor: '#000000',
      dotsColorEnd: '#000000',
      gradientType: 'solid',
      bgColor: '#ffffff',
      bgTransparent: false,
      eyeFrameStyle: 'rounded',
      eyeColor: '#000000',
      eyeballStyle: 'circle',
      eyeballColor: '#000000',
      logoSizeRatio: 0.18,
      logoCardShape: 'none',
      logoCardPadding: 10,
      logoBgColor: '#ffffff',
      canvasRadius: 0,
      outerBorderWidth: 0,
      outerBorderColor: '#000000',
      shadowEffect: 'none',
      shadowColor: '',
      targetSize: 2048,
    };

    const result = renderQRToCanvas(config);
    expect(result.canvas).toBeDefined();
    expect(result.dataUrl).toContain('data:image/png');
    expect(result.modulesCount).toBeGreaterThan(20);
    expect(result.canvas.width).toBe(2048);
    expect(result.canvas.height).toBe(2048);
  });

  it('preserves aspect ratio for non-square layout frames and text styles', () => {
    const config: CanvasQRConfig = {
      data: 'https://generatecustomqr.com',
      errorCorrection: 'M',
      quietZone: 4,
      boxSize: 12,
      dotStyle: 'square',
      dotsColor: '#000000',
      dotsColorEnd: '#000000',
      gradientType: 'solid',
      bgColor: '#ffffff',
      bgTransparent: false,
      eyeFrameStyle: 'square',
      eyeColor: '#000000',
      eyeballStyle: 'square',
      eyeballColor: '#000000',
      logoSizeRatio: 0.18,
      logoCardShape: 'none',
      logoCardPadding: 10,
      logoBgColor: '#ffffff',
      canvasRadius: 0,
      outerBorderWidth: 0,
      outerBorderColor: '#000000',
      shadowEffect: 'none',
      shadowColor: '',
      textStyle: 'bottom_tab',
      frameText: 'SCAN ME',
      targetSize: 1024,
    };

    const result = renderQRToCanvas(config);
    expect(result.canvas).toBeDefined();
    // Bounding Box scaling: max dimension is targetSize (1024), preserving aspect ratio without exceeding targetSize
    expect(Math.max(result.canvas.width, result.canvas.height)).toBe(1024);
    expect(result.canvas.height).toBe(1024);
    expect(result.canvas.width).toBeLessThan(1024);
  });

  it('renders all active dot patterns cleanly without error', () => {
    const dotKeys = Object.keys(DOT_DRAWER_REGISTRY);
    expect(dotKeys.length).toBeGreaterThanOrEqual(DOT_STYLES.length);
    for (const dotStyle of DOT_STYLES) {
      expect(typeof DOT_DRAWER_REGISTRY[dotStyle]).toBe('function');
    }

    for (const dotStyle of dotKeys) {
      const config = getBaseConfig({ dotStyle, targetSize: 256 });
      expect(() => renderQRToCanvas(config)).not.toThrow();
    }
  });

  it('renders all active eye frames and eyeballs cleanly without error', () => {
    const frameKeys = Object.keys(EYE_FRAME_REGISTRY);
    const ballKeys = Object.keys(EYEBALL_REGISTRY);
    expect(frameKeys.length).toBeGreaterThanOrEqual(EYE_FRAME_STYLES.length);
    expect(ballKeys.length).toBeGreaterThanOrEqual(EYEBALL_STYLES.length);
    for (const eyeFrameStyle of EYE_FRAME_STYLES) {
      expect(typeof EYE_FRAME_REGISTRY[eyeFrameStyle]).toBe('function');
    }
    for (const eyeballStyle of EYEBALL_STYLES) {
      expect(typeof EYEBALL_REGISTRY[eyeballStyle]).toBe('function');
    }

    for (const eyeFrameStyle of frameKeys) {
      const config = getBaseConfig({ eyeFrameStyle, targetSize: 256 });
      expect(() => renderQRToCanvas(config)).not.toThrow();
    }

    for (const eyeballStyle of ballKeys) {
      const config = getBaseConfig({ eyeballStyle, targetSize: 256 });
      expect(() => renderQRToCanvas(config)).not.toThrow();
    }
  });

  it('includes leaf eye frame with registry, preview asset, 5-locale parity, and mirrored radii vs leaf_opposite', () => {
    expect(EYE_FRAME_STYLES).toContain('leaf');
    expect(EYE_FRAME_STYLES).toContain('leaf_opposite');

    const publicDir = path.resolve(process.cwd(), 'public', 'previews', 'eye_frames');
    const localesDir = path.resolve(process.cwd(), 'src', 'i18n', 'locales');
    const localeDicts = ['en', 'es', 'de', 'pt', 'tr'].map((loc) =>
      JSON.parse(fs.readFileSync(path.join(localesDir, `${loc}.json`), 'utf8'))
    );

    for (const style of EYE_FRAME_STYLES) {
      expect(typeof EYE_FRAME_REGISTRY[style]).toBe('function');
      expect(fs.existsSync(path.join(publicDir, `${style}.png`))).toBe(true);
      for (const dict of localeDicts) {
        expect(dict.studio.styleNames[style]).toBeTruthy();
      }
    }

    const roundRectCalls: unknown[][] = [];
    const mockCtx = {
      fillStyle: '',
      beginPath: vi.fn(),
      roundRect: vi.fn((...args: unknown[]) => roundRectCalls.push(args)),
      fill: vi.fn(),
    } as unknown as CanvasRenderingContext2D;

    EYE_FRAME_REGISTRY.leaf(mockCtx, 10, 10, 12, '#000000', '#ffffff');
    expect(roundRectCalls).toEqual([
      [10, 10, 84, 84, [0, 18, 0, 18]],
      [22, 22, 60, 60, [0, 6, 0, 6]],
    ]);
  });

  it('renders layout frames and text styles including phone_frame, brackets, chat_bubble, floating_pill', () => {
    const framesToTest = [
      'phone_frame', 'brackets', 'polaroid_frame', 'modern_polaroid', 'art_deco',
      'beer_coaster', 'boba_cup', 'pizza_box', 'wooden_peel', 'retro_stamp',
      'wine_label', 'neon_glow_frame', 'cut_corners', 'floating_shadow',
      'glassmorphism_frame', 'gold_foil_menu', 'minimal_border', 'minimal_rounded',
      'museum_mat', 'polaroid_minimal', 'ramen_bowl', 'sharp_minimal',
      'takeout_box', 'wireframe'
    ];
    for (const frameStyle of framesToTest) {
      const config = getBaseConfig({ frameStyle, frameColor: '#2b2b2b', targetSize: 300 });
      expect(() => renderQRToCanvas(config)).not.toThrow();
    }

    const textStylesToTest = [
      'chat_bubble', 'floating_pill', 'bottom_text', 'floating_badge',
      'speech_bubble', 'app_store_badge', 'top_pill', 'video_play_pill',
      'waiter_tray', 'mail_envelope', 'speed_lines_frame', 'delivery_scooter'
    ];
    for (const textStyle of textStylesToTest) {
      const config = getBaseConfig({ textStyle, frameText: 'SCAN ME', frameColor: '#1e3a8a', targetSize: 300 });
      expect(() => renderQRToCanvas(config)).not.toThrow();
    }
  });

  it('supports autoAlignEyes toggling for directional eye frames', () => {
    const autoCfg = getBaseConfig({ eyeFrameStyle: 'droplet_tl', autoAlignEyes: true, targetSize: 280 });
    const literalCfg = getBaseConfig({ eyeFrameStyle: 'droplet_tl', autoAlignEyes: false, targetSize: 280 });
    expect(() => renderQRToCanvas(autoCfg)).not.toThrow();
    expect(() => renderQRToCanvas(literalCfg)).not.toThrow();

    const angledAuto = getBaseConfig({ eyeFrameStyle: 'angled_leaf', autoAlignEyes: true, targetSize: 280 });
    const angledLiteral = getBaseConfig({ eyeFrameStyle: 'angled_leaf', autoAlignEyes: false, targetSize: 280 });
    expect(() => renderQRToCanvas(angledAuto)).not.toThrow();
    expect(() => renderQRToCanvas(angledLiteral)).not.toThrow();
  });

  it('getVisibleEyeStyles hides redundant directional variants when autoAlign is on', () => {
    const withLeaf = getVisibleEyeStyles(EYE_FRAME_STYLES, 'leaf', true);
    expect(withLeaf).toContain('leaf');
    expect(withLeaf).not.toContain('leaf_opposite');

    const withTopLeaf = getVisibleEyeStyles(EYE_FRAME_STYLES, 'perfect_leaf_tl', true);
    expect(withTopLeaf).toContain('perfect_leaf_tl');
    expect(withTopLeaf).not.toContain('perfect_leaf_tr');

    const withLeftRounded = getVisibleEyeStyles(EYE_FRAME_STYLES, 'left_rounded', true);
    expect(withLeftRounded).toContain('left_rounded');
    expect(withLeftRounded).not.toContain('right_rounded');

    const withDropletBr = getVisibleEyeStyles(EYE_FRAME_STYLES, 'droplet_br', true);
    expect(withDropletBr).toContain('droplet_br');
    expect(withDropletBr).not.toContain('droplet_tl');
    expect(withDropletBr).not.toContain('droplet_tr');
    expect(withDropletBr).not.toContain('droplet_bl');

    const allStyles = getVisibleEyeStyles(EYE_FRAME_STYLES, 'leaf', false);
    expect(allStyles.length).toBe(EYE_FRAME_STYLES.length);
  });
});
