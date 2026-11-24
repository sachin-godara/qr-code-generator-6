import type { QRSettings } from '@/types/qr';
import type { CanvasQRConfig } from '@/engines/clientQR/types';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { canvasToBlob } from '@/engines/clientQR/canvasFactory';

export interface ExportWorkerRequest {
  type: 'RENDER_EXPORT';
  settings: QRSettings;
  targetSize: number;
  logoDataUrl?: string | null;
}

export type ExportWorkerResponse =
  | { type: 'PROGRESS'; percent: number; stage: string }
  | { type: 'SUCCESS'; blob: Blob; targetSize: number }
  | { type: 'ERROR'; error: string };

const GRADIENT_MAP: Record<string, CanvasQRConfig['gradientType']> = {
  'Solid Color': 'solid',
  'Vertical Gradient': 'linear-v',
  'Horizontal Gradient': 'linear-h',
  'Radial Gradient': 'radial',
  'Diagonal (TL to BR)': 'diagonal-tl-br',
  'Diagonal (TR to BL)': 'diagonal-tr-bl',
};

const CARD_SHAPE_MAP: Record<string, CanvasQRConfig['logoCardShape']> = {
  'None': 'none',
  'Circle': 'circle',
  'Rounded Square': 'rounded',
};

self.onmessage = async (e: MessageEvent<ExportWorkerRequest>) => {
  const { type, settings, targetSize, logoDataUrl } = e.data;
  if (type !== 'RENDER_EXPORT') return;

  try {
    self.postMessage({
      type: 'PROGRESS',
      percent: 15,
      stage: `Initializing ${targetSize}px vector canvas...`,
    } as ExportWorkerResponse);

    // 1. Decode logo bitmap if present
    let logoImage: ImageBitmap | null = null;
    if (logoDataUrl) {
      try {
        const resp = await fetch(logoDataUrl);
        const blob = await resp.blob();
        logoImage = await createImageBitmap(blob);
      } catch (err) {
        console.warn('[qrExportWorker] Could not decode logo bitmap, proceeding without logo:', err);
      }
    }

    self.postMessage({
      type: 'PROGRESS',
      percent: 30,
      stage: `Building ${targetSize}px module matrix...`,
    } as ExportWorkerResponse);

    // 2. Map config
    const grad = GRADIENT_MAP[settings.gradient_type] || 'solid';
    const cardShape = CARD_SHAPE_MAP[settings.logo_card_shape] || 'none';

    const config: CanvasQRConfig = {
      data: settings.contentData || 'https://example.com',
      errorCorrection: (settings.error_correction as any) || 'M',
      quietZone: settings.quiet_zone ?? 4,
      boxSize: 12,

      // Dots
      dotStyle: settings.dots_style || 'square',
      dotsColor: settings.dots_color || '#000000',
      dotsColorEnd: settings.dots_color_end || settings.dots_color || '#000000',
      gradientType: grad,

      // Background
      bgColor: settings.bg_color || '#ffffff',
      bgTransparent: settings.bg_transparent ?? false,

      // Eyes
      linkEyes: settings.link_eyes ?? true,
      eyeFrameStyle: settings.eye_frame_style || 'square',
      eyeColor: settings.eye_color || settings.dots_color || '#000000',
      eyeballStyle: settings.eyeball_style || 'square',
      eyeballColor: settings.eyeball_color || settings.eye_color || settings.dots_color || '#000000',

      // Corner overrides
      eyeFrameStyleTL: settings.eye_frame_style_tl,
      eyeFrameStyleTR: settings.eye_frame_style_tr,
      eyeFrameStyleBL: settings.eye_frame_style_bl,
      eyeColorTL: settings.eye_color_tl,
      eyeColorTR: settings.eye_color_tr,
      eyeColorBL: settings.eye_color_bl,
      eyeballStyleTL: settings.eyeball_style_tl,
      eyeballStyleTR: settings.eyeball_style_tr,
      eyeballStyleBL: settings.eyeball_style_bl,
      eyeballColorTL: settings.eyeball_color_tl,
      eyeballColorTR: settings.eyeball_color_tr,
      eyeballColorBL: settings.eyeball_color_bl,

      // Logo
      logoImage,
      logoSizeRatio: settings.logo_size_ratio || 0.18,
      logoCardShape: cardShape,
      logoCardPadding: settings.logo_card_padding ?? 10,
      logoBgColor: settings.logo_bg_color || '#ffffff',

      // Effects
      canvasRadius: settings.canvas_radius || 0,
      outerBorderWidth: settings.canvas_border_width || 0,
      outerBorderColor: settings.canvas_border_color || '#000000',
      shadowEffect: (settings.effect_shadow as any) || 'none',
      shadowColor: settings.effect_shadow_color || '',

      // Frame
      frameStyle: settings.frame_style || 'none',
      frameColor: settings.frame_color || '#000000',
      framePadding: settings.frame_padding ?? 20,
      frameRadius: settings.frame_radius ?? 12,
      frameBorder: settings.frame_border ?? 4,

      // Text Frame
      textStyle: settings.text_style || 'none',
      frameText: settings.frame_text || '',
      frameTextColor: settings.frame_text_color || '#ffffff',
      frameFont: settings.frame_font || 'Outfit',
      frameTextSize: settings.frame_text_size ?? 16,

      targetSize,
    };

    self.postMessage({
      type: 'PROGRESS',
      percent: 55,
      stage: `Applying geometric eye styles & layout framing...`,
    } as ExportWorkerResponse);

    // 3. Render directly onto OffscreenCanvas
    const result = renderQRToCanvas(config);

    self.postMessage({
      type: 'PROGRESS',
      percent: 85,
      stage: `Compressing background ${targetSize}px PNG...`,
    } as ExportWorkerResponse);

    // 4. Convert OffscreenCanvas to PNG Blob in background
    const blob = await canvasToBlob(result.canvas, 'image/png');

    self.postMessage({
      type: 'SUCCESS',
      blob,
      targetSize,
    } as ExportWorkerResponse);
  } catch (err: any) {
    self.postMessage({
      type: 'ERROR',
      error: err?.message || String(err),
    } as ExportWorkerResponse);
  }
};

