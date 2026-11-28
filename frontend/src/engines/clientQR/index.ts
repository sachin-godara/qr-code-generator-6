import type { QRSettings } from '@/types/qr';
import { renderQRToCanvas, type RenderResult } from './canvasRenderer';
import { resolveLogoPayload } from '@/services/qrApi';
import { buildCanvasQRConfig } from './configBuilder';

export * from './types';
export * from './qrMatrix';
export * from './drawerRegistry';
export * from './eyeRegistry';
export * from './frameEngine';
export * from './canvasRenderer';
export * from './previewGenerator';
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
export async function renderQRFromSettings(
  settings: QRSettings,
  options?: { targetSize?: number; noStretching?: boolean }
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

  // 2. Resolve background canvas image
  let bgImg: HTMLImageElement | null = null;
  if (settings.bg_image) {
    try {
      bgImg = await loadImageAsync(settings.bg_image);
    } catch (err) {
      console.warn('[clientQR] Background image loading failed:', err);
    }
  }

  const config = buildCanvasQRConfig(settings, {
    logoImage: logoImg,
    bgImage: bgImg,
    targetSize: options?.targetSize,
    noStretching: options?.noStretching,
  });

  return renderQRToCanvas(config);
}
