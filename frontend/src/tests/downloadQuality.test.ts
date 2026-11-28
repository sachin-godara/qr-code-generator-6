import { describe, it, expect, vi } from 'vitest';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { renderQRFromSettings } from '@/engines/clientQR';
import { exportHighResQR } from '@/services/qrExportService';
import type { CanvasQRConfig } from '@/engines/clientQR/types';
import type { QRSettings } from '@/types/qr';

function getMockConfig(overrides: Partial<CanvasQRConfig> = {}): CanvasQRConfig {
  return {
    data: 'https://generatecustomqr.com/download-quality-test',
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
    ...overrides,
  };
}

function getMockSettings(overrides: Partial<QRSettings> = {}): QRSettings {
  return {
    contentData: 'https://generatecustomqr.com/quality',
    error_correction: 'M',
    quiet_zone: 4,
    box_size: 12,
    dots_style: 'square',
    dots_color: '#000000',
    dots_color_end: '#000000',
    gradient_type: 'Solid Color',
    bg_color: '#ffffff',
    bg_transparent: false,
    eye_frame_style: 'square',
    eye_color: '#000000',
    eyeball_style: 'square',
    eyeball_color: '#000000',
    logo_size_ratio: 0.18,
    logo_card_shape: 'None',
    logo_card_padding: 10,
    logo_bg_color: '#ffffff',
    canvas_radius: 0,
    canvas_border_width: 0,
    canvas_border_color: '#000000',
    effect_shadow: 'none',
    effect_shadow_color: '',
    frame_style: 'none',
    text_style: 'none',
    ...overrides,
  } as QRSettings;
}

describe('Download Quality & Scaling Engine', () => {
  describe('Plain QR Native Resolution & Stretching Prevention', () => {
    it.each([1024, 2048, 4096])(
      'renders plain QR with noStretching: true at %dpx without blur or cropping',
      (targetSize) => {
        const config = getMockConfig({
          targetSize,
          noStretching: true,
        });

        const result = renderQRToCanvas(config);
        expect(result.canvas).toBeDefined();
        // The canvas should match targetSize exactly
        expect(result.canvas.width).toBe(targetSize);
        expect(result.canvas.height).toBe(targetSize);
        expect(result.modulesCount).toBeGreaterThan(20);
      }
    );

    it('centers integer modules onto target canvas with background padding when noStretching: true', () => {
      const targetSize = 1000;
      const config = getMockConfig({
        targetSize,
        noStretching: true,
      });

      const result = renderQRToCanvas(config);
      expect(result.canvas.width).toBe(targetSize);
      expect(result.canvas.height).toBe(targetSize);
    });

    it('supports standard scaling when noStretching is false', () => {
      const config = getMockConfig({
        targetSize: 1024,
        noStretching: false,
      });

      const result = renderQRToCanvas(config);
      expect(result.canvas.width).toBe(1024);
      expect(result.canvas.height).toBe(1024);
    });
  });

  describe('Framed QR Dimension Parity (Bounding Box Scaling)', () => {
    it('standardizes framed QR scaling on Bounding Box and never exceeds targetSize', () => {
      // bottom_tab text frame has a bottom banner, making height > width
      const baseConfig = getMockConfig({
        textStyle: 'bottom_tab',
        frameText: 'SCAN HERE',
      });
      const unscaled = renderQRToCanvas(baseConfig);
      const originalAspect = unscaled.canvas.height / unscaled.canvas.width;
      expect(originalAspect).toBeGreaterThan(1.0);

      const targetSize = 1024;
      const scaledConfig = getMockConfig({
        textStyle: 'bottom_tab',
        frameText: 'SCAN HERE',
        targetSize,
      });
      const scaled = renderQRToCanvas(scaledConfig);

      // Max dimension must strictly equal targetSize, not exceed it
      expect(Math.max(scaled.canvas.width, scaled.canvas.height)).toBe(targetSize);
      expect(scaled.canvas.height).toBe(targetSize);
      expect(scaled.canvas.width).toBeLessThan(targetSize);

      // Aspect ratio must be preserved within 1%
      const scaledAspect = scaled.canvas.height / scaled.canvas.width;
      expect(Math.abs(scaledAspect - originalAspect) / originalAspect).toBeLessThan(0.01);
    });

    it('preserves aspect ratio and bounds for layout frames', () => {
      const targetSize = 1500;
      const config = getMockConfig({
        frameStyle: 'phone_frame',
        targetSize,
      });

      const result = renderQRToCanvas(config);
      expect(Math.max(result.canvas.width, result.canvas.height)).toBe(targetSize);
      expect(result.canvas.width).toBeLessThanOrEqual(targetSize);
      expect(result.canvas.height).toBeLessThanOrEqual(targetSize);
    });
  });

  describe('Pipeline Connectivity for noStretching', () => {
    it('buildCanvasQRConfig maps noStretching from overrides and settings', () => {
      const settings = getMockSettings({ no_stretching: true } as any);
      const config1 = buildCanvasQRConfig(settings);
      expect(config1.noStretching).toBe(true);

      const config2 = buildCanvasQRConfig(settings, { noStretching: false });
      expect(config2.noStretching).toBe(false);

      const settingsFalse = getMockSettings({ no_stretching: false } as any);
      const config3 = buildCanvasQRConfig(settingsFalse, { noStretching: true });
      expect(config3.noStretching).toBe(true);
    });

    it('renderQRFromSettings respects noStretching option', async () => {
      const settings = getMockSettings();
      const res = await renderQRFromSettings(settings, {
        targetSize: 1024,
        noStretching: true,
      });
      expect(res.canvas.width).toBe(1024);
      expect(res.canvas.height).toBe(1024);
    });

    it('exportHighResQR passes noStretching through the export pipeline', async () => {
      const settings = getMockSettings();
      const blob = await exportHighResQR(settings, {
        targetSize: 1024,
        noStretching: true,
      });
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('image/png');
    });
  });

  describe('Frame Scaling Safety (No Crashes or Negative Radii)', () => {
    it('handles negative or zero frameRadius safely without IndexSizeError', () => {
      const configZero = getMockConfig({
        frameStyle: 'border',
        frameRadius: 0,
        targetSize: 512,
      });
      expect(() => renderQRToCanvas(configZero)).not.toThrow();

      const configNegative = getMockConfig({
        frameStyle: 'border',
        frameRadius: -15,
        targetSize: 512,
      });
      expect(() => renderQRToCanvas(configNegative)).not.toThrow();
    });

    it('handles extreme frameBorder thickness safely without inverted coordinates', () => {
      const config = getMockConfig({
        textStyle: 'chat_bubble',
        frameBorder: 120,
        frameRadius: 10,
        targetSize: 512,
      });
      expect(() => renderQRToCanvas(config)).not.toThrow();
    });

    it('renders various decorative frame styles at high resolution safely', () => {
      const frames = ['circular_frame', 'dotted_border', 'retro_stamp', 'badges', 'phone_frame'];
      for (const frameStyle of frames) {
        const config = getMockConfig({
          frameStyle,
          frameBorder: 8,
          frameRadius: 20,
          targetSize: 1024,
        });
        expect(() => renderQRToCanvas(config)).not.toThrow();
      }
    });

    it('verifies coffee_mug at 8K (8192px) scales handle width proportionally and matches preview proportions', () => {
      const previewConfig = getMockConfig({
        textStyle: 'coffee_mug',
        frameText: 'COFFEE',
        boxSize: 12,
      });
      const previewResult = renderQRToCanvas(previewConfig);
      const previewW = previewResult.canvas.width;
      const previewH = previewResult.canvas.height;
      const previewAspect = previewH / previewW;

      const previewCtx = previewResult.canvas.getContext('2d') as any;
      const previewCalls = previewCtx.roundRect.mock.calls;
      // Handle outer roundRect is call index 0: [hx1, hy1, handleWidth, handleHeight, radius]
      const previewHandleW = previewCalls[0][2];
      const previewHandleRatio = previewHandleW / previewW;

      const hiResConfig = getMockConfig({
        textStyle: 'coffee_mug',
        frameText: 'COFFEE',
        targetSize: 8192,
      });
      const hiResResult = renderQRToCanvas(hiResConfig);
      const hiResW = hiResResult.canvas.width;
      const hiResH = hiResResult.canvas.height;
      const hiResAspect = hiResH / hiResW;

      let hiResCtx = hiResResult.canvas.getContext('2d') as any;
      let hiResCalls = hiResCtx.roundRect.mock.calls;
      if (hiResCalls.length === 0 && hiResCtx.drawImage.mock.calls.length > 0) {
        const innerCanvas = hiResCtx.drawImage.mock.calls[0][0];
        hiResCtx = innerCanvas.getContext('2d');
        hiResCalls = hiResCtx.roundRect.mock.calls;
      }
      expect(hiResCalls.length).toBeGreaterThan(0);
      const hiResHandleW = hiResCalls[0][2];
      const hiResHandleRatio = hiResHandleW / hiResW;

      // 1. Max dimension reaches targetSize exactly
      expect(Math.max(hiResW, hiResH)).toBe(8192);

      // 2. Aspect ratio is preserved within 1.5% of preview
      expect(Math.abs(hiResAspect - previewAspect) / previewAspect).toBeLessThan(0.015);

      // 3. Handle width scales proportionally with canvas (>= 6% of canvas width, not a collapsed 18px line)
      expect(hiResHandleRatio).toBeGreaterThanOrEqual(0.06);
      expect(hiResHandleW).toBeGreaterThan(400);

      // 4. Handle ratio matches preview ratio within 2% margin
      expect(Math.abs(hiResHandleRatio - previewHandleRatio)).toBeLessThan(0.02);
    });
  });
});
