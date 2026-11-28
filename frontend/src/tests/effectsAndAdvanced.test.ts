import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { buildCanvasQRConfig } from '@/engines/clientQR';
import { defaultSettings, type QRSettings } from '@/types/qr';
import type { CanvasQRConfig } from '@/engines/clientQR/types';

function createMockCanvas(w = 100, h = 100): HTMLCanvasElement {
  const calls: string[] = [];
  const canvas = {
    width: w,
    height: h,
    _calls: calls,
    getContext: () => ({
      fillRect: vi.fn((x, y, w, h) => calls.push(`fillRect:${w}x${h}`)),
      clearRect: vi.fn(),
      beginPath: vi.fn(() => calls.push('beginPath')),
      roundRect: vi.fn((x, y, w, h, r) => calls.push(`roundRect:${w}x${h}:${r}`)),
      fill: vi.fn(() => calls.push('fill')),
      stroke: vi.fn(),
      save: vi.fn(() => calls.push('save')),
      restore: vi.fn(() => calls.push('restore')),
      clip: vi.fn(() => calls.push('clip')),
      drawImage: vi.fn((img, x, y, w, h) => calls.push(`drawImage:${w || img.width}x${h || img.height}`)),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      measureText: (text: string) => ({ width: text.length * 10 }),
      fillText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      globalCompositeOperation: 'source-over',
      globalAlpha: 1,
    }),
    toDataURL: () => 'data:image/png;base64,mock',
    toBlob: (cb: any) => cb(new Blob(['mock'], { type: 'image/png' })),
  } as unknown as HTMLCanvasElement;
  return canvas;
}

describe('Effects & Advanced Features Suite', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return createMockCanvas(300, 300);
      }
      return document.createElement(tagName);
    });
  });

  it('renders 0px-border drop shadow without clipping', () => {
    const config: CanvasQRConfig = {
      data: 'https://example.com',
      errorCorrection: 'M',
      quietZone: 4,
      boxSize: 10,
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
      canvasRadius: 16,
      outerBorderWidth: 0,
      outerBorderColor: '#000000',
      shadowEffect: 'elevated',
      shadowColor: '#00000033',
    };

    const result = renderQRToCanvas(config);
    expect(result.canvas).toBeDefined();
    // Canvas dimensions should include elevated shadow clearance margin
    expect(result.canvas.width).toBeGreaterThan(300);
    expect(result.canvas.height).toBeGreaterThan(300);
    // Base card must be filled to cast shadow even with outerBorderWidth = 0
    expect((result.canvas as any)._calls).toContain('fill');
    expect((result.canvas as any)._calls).toContain('clip');
  });

  it('correctly inverts colors in buildCanvasQRConfig', () => {
    const settings: QRSettings = {
      ...defaultSettings,
      dots_color: '#112233',
      bg_color: '#ffffff',
      dots_color_end: '#445566',
      gradient_type: 'Vertical Gradient',
      invert_colors: true,
      eye_color: '#112233',
      eyeball_color: '#112233',
    };

    const config = buildCanvasQRConfig(settings);
    // Foreground and background should be swapped
    expect(config.dotsColor).toBe('#ffffff');
    expect(config.bgColor).toBe('#112233');
    // Eyes should follow inverted foreground
    expect(config.eyeColor).toBe('#ffffff');
    expect(config.eyeballColor).toBe('#ffffff');
    // Gradient end should be inverted
    expect(config.dotsColorEnd).not.toBe('#445566');
  });

  it('preserves aspect ratio with cover fit for background canvas image', () => {
    const mockBg = {
      width: 1920,
      height: 1080,
    } as unknown as HTMLImageElement;

    const config: CanvasQRConfig = {
      data: 'https://example.com',
      errorCorrection: 'M',
      quietZone: 4,
      boxSize: 10,
      dotStyle: 'square',
      dotsColor: '#000000',
      dotsColorEnd: '#000000',
      gradientType: 'solid',
      bgColor: '#ffffff',
      bgTransparent: false,
      bgImage: mockBg,
      bgImageOpacity: 80,
      bgBlendMode: 'multiply',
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
    };

    const result = renderQRToCanvas(config);
    expect(result.canvas).toBeDefined();
    expect(result.modulesCount).toBeGreaterThan(0);
    // Cover-fit background image should be drawn via drawImage
    const drawCalls = (result.canvas as any)._calls.filter((c: string) => c.startsWith('drawImage'));
    expect(drawCalls.length).toBeGreaterThan(0);
  });

  it('respects box_size parameter for custom resolution', () => {
    const settingsSmall: QRSettings = {
      ...defaultSettings,
      box_size: 6,
    };
    const settingsLarge: QRSettings = {
      ...defaultSettings,
      box_size: 20,
    };

    const configSmall = buildCanvasQRConfig(settingsSmall);
    const configLarge = buildCanvasQRConfig(settingsLarge);

    expect(configSmall.boxSize).toBe(6);
    expect(configLarge.boxSize).toBe(20);

    const resSmall = renderQRToCanvas(configSmall);
    const resLarge = renderQRToCanvas(configLarge);

    expect(resLarge.canvas.width).toBeGreaterThan(resSmall.canvas.width);
  });
});
