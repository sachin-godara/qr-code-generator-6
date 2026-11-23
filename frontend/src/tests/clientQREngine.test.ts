import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import type { CanvasQRConfig } from '@/engines/clientQR/types';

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
    expect(result.canvas.width).toBe(1024);
    // Height should be larger than width because bottom_tab has a bottom text banner!
    expect(result.canvas.height).toBeGreaterThan(1024);
  });
});
