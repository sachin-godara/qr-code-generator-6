import type { QRSettings } from '@/types/qr';
import type { CanvasQRConfig } from './types';
import { renderQRToCanvas, type RenderResult } from './canvasRenderer';
import { resolveLogoPayload } from '@/services/qrApi';

export * from './types';
export * from './qrMatrix';
export * from './drawerRegistry';
export * from './eyeRegistry';
export * from './frameEngine';
export * from './canvasRenderer';
export * from './previewGenerator';

// In-memory image element cache to avoid re-decoding base64/dataURLs on every slider movement
const logoImageCache = new Map<string, HTMLImageElement>();

export function loadImageAsync(src: string): Promise<HTMLImageElement> {
  const cached = logoImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      logoImageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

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

export function buildCanvasQRConfig(
  settings: QRSettings,
  overrides?: Partial<CanvasQRConfig>
): CanvasQRConfig {
  const grad = GRADIENT_MAP[settings.gradient_type] || 'solid';
  const cardShape = CARD_SHAPE_MAP[settings.logo_card_shape] || 'none';

  return {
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
    logoSizeRatio: settings.logo_size_ratio || 0.18,
    logoCardShape: cardShape,
    logoCardPadding: settings.logo_card_padding ?? 10,
    logoBgColor: settings.logo_bg_color || '#ffffff',

    // Canvas effects
    canvasRadius: settings.canvas_radius || 0,
    outerBorderWidth: settings.canvas_border_width || 0,
    outerBorderColor: settings.canvas_border_color || '#000000',
    shadowEffect: (settings.effect_shadow as any) || 'none',
    shadowColor: settings.effect_shadow_color || 'rgba(0, 0, 0, 0.2)',

    // Layout frames
    frameStyle: settings.frame_style || 'none',
    frameColor: settings.frame_color || '#18181b',
    framePadding: settings.frame_padding ?? 32,
    frameRadius: settings.frame_radius ?? 24,
    frameBorder: settings.frame_border ?? 4,

    // Text frames
    textStyle: settings.text_style || 'none',
    frameText: settings.frame_text || 'SCAN ME',
    frameTextColor: settings.frame_text_color || '#ffffff',
    frameTextSize: settings.frame_text_size || 40,
    fontName: settings.font_name || 'Outfit (Modern)',

    ...overrides
  };
}

/**
 * Main client-side rendering entry point:
 * Takes QRSettings and returns high-speed Canvas 2D render result (<2ms).
 */
export async function renderQRFromSettings(
  settings: QRSettings,
  options?: { targetSize?: number }
): Promise<RenderResult> {
  // 1. Resolve preset logo or custom uploaded logo
  let logoImg: HTMLImageElement | null = null;
  const hasLogo = (settings.preset_logo && settings.preset_logo !== 'None') || Boolean(settings.logo_image);
  
  if (hasLogo) {
    try {
      const payload = await resolveLogoPayload(settings);
      if (payload.logo_image) {
        logoImg = await loadImageAsync(payload.logo_image);
      }
    } catch (err) {
      console.warn('[clientQR] Logo resolution failed, rendering without logo:', err);
    }
  }

  const config = buildCanvasQRConfig(settings, {
    logoImage: logoImg,
    targetSize: options?.targetSize,
  });

  return renderQRToCanvas(config);
}
