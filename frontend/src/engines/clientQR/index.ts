import type { QRSettings } from '@/types/qr';
import { renderQRToCanvas, type RenderResult } from './canvasRenderer';
import { resolveLogoPayload } from '@/services/qrApi';
import { buildCanvasQRConfig } from './configBuilder';
import { ensureClientFontLoaded, rasterizeLogoHalftoneMaskDataUrl } from './halftoneMaskRasterizer';

export * from './types';
export * from './qrMatrix';
export * from './drawerRegistry';
export * from './eyeRegistry';
export * from './frameEngine';
export * from './canvasRenderer';
export * from './previewGenerator';
export * from './halftone';
export * from './animationEngine';
export * from './gifEncoder';
export * from './logoProcessor';
export * from './vector';
// Re-export pure config helpers (also used by qrExportWorker — must stay React-free)
export { buildCanvasQRConfig, invertHex, GRADIENT_MAP, CARD_SHAPE_MAP } from './configBuilder';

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

/**
 * Main client-side rendering entry point:
 * Takes QRSettings and returns high-speed Canvas 2D render result (<2ms).
 */
export async function resolveClientCanvasConfig(
  settings: QRSettings,
  options?: { targetSize?: number; noStretching?: boolean }
) {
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

  // 2. Resolve background canvas image or halftone logo/monogram mask
  let bgImg: HTMLImageElement | null = null;
  if (settings.bg_image) {
    try {
      bgImg = await loadImageAsync(settings.bg_image);
    } catch (err) {
      console.warn('[clientQR] Background image loading failed:', err);
    }
  }

  let halftoneMaskImg: HTMLImageElement | null = null;
  if (
    settings.halftone_mask_type === 'logo' &&
    settings.halftone_logo_name &&
    settings.halftone_logo_name !== 'None'
  ) {
    try {
      const prelimConfig = buildCanvasQRConfig(settings);
      const maskUrl = await rasterizeLogoHalftoneMaskDataUrl({
        logoName: settings.halftone_logo_name,
        style: settings.halftone_mask_style,
        colorMode: settings.halftone_mask_color_mode,
        customColor: settings.halftone_mask_color,
        dotsColor: prelimConfig.dotsColor,
        backColor: prelimConfig.bgColor,
        maskScale: settings.halftone_mask_scale ?? 1.0,
        size: Math.min(1024, Math.max(400, options?.targetSize || 600)),
      });
      if (maskUrl) {
        halftoneMaskImg = await loadImageAsync(maskUrl);
      }
    } catch (err) {
      console.warn('[clientQR] Halftone logo mask loading failed:', err);
    }
  } else if (
    settings.halftone_mask_type === 'monogram' &&
    settings.halftone_monogram_text?.trim()
  ) {
    await ensureClientFontLoaded(settings.halftone_monogram_font || settings.font_name);
  }

  if (
    settings.animation_style === 'orbiting_seal' ||
    (settings.text_style && settings.text_style !== 'none')
  ) {
    await ensureClientFontLoaded(settings.font_name);
  }

  return buildCanvasQRConfig(settings, {
    logoImage: logoImg,
    bgImage: bgImg,
    halftoneMaskImage: halftoneMaskImg,
    targetSize: options?.targetSize,
    noStretching: options?.noStretching,
  });
}

export async function renderQRFromSettings(
  settings: QRSettings,
  options?: { targetSize?: number; noStretching?: boolean }
): Promise<RenderResult> {
  const config = await resolveClientCanvasConfig(settings, options);
  return renderQRToCanvas(config);
}
