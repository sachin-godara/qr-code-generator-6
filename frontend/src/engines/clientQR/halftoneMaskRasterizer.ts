import { getPresetLogoSvgString } from '@/data/presetLogoSvgs';
import { resolveStudioFontSpec } from '@/data/studioFontManifest';
import { ensureStudioFontsLoaded } from '@/utils/loadStudioFonts';
import {
  drawHalftoneMaskBackdropToCtx,
  renderSilhouetteBackdropFromCanvas,
  resolveHalftoneMaskPalette,
  SILHOUETTE_MASK_STYLES,
} from './halftone';
import type { AnyCanvasContext } from './canvasFactory';

const halftoneMaskDataUrlCache = new Map<string, string>();

/**
 * Rasterizes any of the 45 preset SVG icons into a crisp PNG data URL
 * styled with the active halftone mask backdrop (soft_card, bold_badge, clean_glyph).
 */
export function rasterizeLogoHalftoneMaskDataUrl(options: {
  logoName?: string;
  style?: string;
  colorMode?: string;
  customColor?: string;
  dotsColor?: string;
  backColor?: string;
  maskScale?: number;
  size?: number;
}): Promise<string | null> {
  const logoName = (options.logoName || '').trim();
  if (!logoName || logoName.toLowerCase() === 'none') {
    return Promise.resolve(null);
  }
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }

  const size = Math.max(128, Math.round(options.size || 600));
  const style = options.style || 'soft_card';
  const colorMode = options.colorMode || 'brand';
  const customColor = options.customColor || '#6366f1';
  const dotsColor = options.dotsColor || '#000000';
  const backColor = options.backColor || '#ffffff';
  const maskScale = Math.max(0.4, Math.min(1.4, options.maskScale ?? 1.0));

  const cacheKey = `${logoName}:${style}:${colorMode}:${customColor}:${dotsColor}:${backColor}:${maskScale.toFixed(2)}:${size}`;
  const cached = halftoneMaskDataUrlCache.get(cacheKey);
  if (cached) {
    return Promise.resolve(cached);
  }

  const palette = resolveHalftoneMaskPalette({
    maskType: 'logo',
    logoName,
    style,
    colorMode,
    customColor,
    dotsColor,
    backColor,
    maskScale,
  });

  const svgStr = getPresetLogoSvgString(
    logoName,
    palette.fgHex,
    palette.secondaryHex,
    palette.secondaryHex
  );
  if (!svgStr) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const img = new Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d') as AnyCanvasContext | null;
        if (ctx) {
          const glyphPx = Math.round(size * palette.glyphRatio);
          const offset = Math.round((size - glyphPx) * 0.5);
          const isBrandIg = logoName.toLowerCase() === 'instagram' && colorMode.toLowerCase() === 'brand';

          const fgCanvas = document.createElement('canvas');
          fgCanvas.width = size;
          fgCanvas.height = size;
          const fgCtx = fgCanvas.getContext('2d');
          if (fgCtx) {
            if (isBrandIg) {
              const gCanvas = document.createElement('canvas');
              gCanvas.width = glyphPx;
              gCanvas.height = glyphPx;
              const gCtx = gCanvas.getContext('2d');
              if (gCtx) {
                gCtx.drawImage(img as any, 0, 0, glyphPx, glyphPx);
                gCtx.globalCompositeOperation = 'source-in';
                const grad = gCtx.createLinearGradient(0, 0, glyphPx, glyphPx);
                grad.addColorStop(0, '#833ab4');
                grad.addColorStop(0.5, '#e1306c');
                grad.addColorStop(1, '#f56040');
                gCtx.fillStyle = grad;
                gCtx.fillRect(0, 0, glyphPx, glyphPx);
                fgCtx.drawImage(gCanvas as any, offset, offset, glyphPx, glyphPx);
              } else {
                fgCtx.drawImage(img as any, offset, offset, glyphPx, glyphPx);
              }
            } else {
              fgCtx.drawImage(img as any, offset, offset, glyphPx, glyphPx);
            }

            if (SILHOUETTE_MASK_STYLES.has(palette.style)) {
              renderSilhouetteBackdropFromCanvas(ctx, fgCanvas, size, palette, isBrandIg);
            } else {
              drawHalftoneMaskBackdropToCtx(ctx, size, palette);
              ctx.drawImage(fgCanvas as any, 0, 0, size, size);
            }
          } else {
            drawHalftoneMaskBackdropToCtx(ctx, size, palette);
            ctx.drawImage(img as any, offset, offset, glyphPx, glyphPx);
          }

          const pngUrl = canvas.toDataURL('image/png');
          halftoneMaskDataUrlCache.set(cacheKey, pngUrl);
          URL.revokeObjectURL(url);
          resolve(pngUrl);
          return;
        }
      } catch {
        // Fallback safely below
      }
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Ensures the chosen self-hosted studio font family is loaded on document.fonts before monogram/banner drawing.
 */
export async function ensureClientFontLoaded(fontName?: string): Promise<void> {
  if (typeof document === 'undefined' || !fontName) {
    return;
  }
  const spec = resolveStudioFontSpec(fontName);
  ensureStudioFontsLoaded();
  try {
    if (document.fonts?.check?.(`bold 32px "${spec.family}"`)) {
      return;
    }
    if (typeof FontFace !== 'undefined' && document.fonts?.add) {
      const origin = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
        ? window.location.origin
        : '';
      const face = new FontFace(spec.family, `url(${origin}${spec.path})`, { weight: 'bold' });
      await face.load();
      document.fonts.add(face);
    } else if (document.fonts?.load) {
      await document.fonts.load(`bold 64px "${spec.family}"`);
    }
  } catch {
    // Non-fatal in test/headless environments
  }
}
