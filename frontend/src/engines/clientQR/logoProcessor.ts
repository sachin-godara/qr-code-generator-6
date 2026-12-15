import { createCanvas, type AnyCanvas, type AnyCanvasContext } from './canvasFactory';
import { hexToRgb } from './frames/colorAndFontUtils';

export interface LogoImageSource {
  width?: number;
  height?: number;
  naturalWidth?: number;
  naturalHeight?: number;
}

const MAX_LOGO_PROCESS_DIM = 2048;

/**
 * Strips pixels matching `targetHex` within Euclidean RGB `tolerance` (0..255),
 * mirroring backend `make_color_transparent`.
 */
export function stripLogoBackgroundPixels(
  data: Uint8ClampedArray,
  targetHex: string,
  tolerance: number
): void {
  const [tr, tg, tb] = hexToRgb(targetHex || '#ffffff');
  const clampedTol = Math.max(0, Math.min(255, Number.isFinite(tolerance) ? tolerance : 30));
  const tolSq = clampedTol * clampedTol;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const dr = data[i] - tr;
    const dg = data[i + 1] - tg;
    const db = data[i + 2] - tb;
    if (dr * dr + dg * dg + db * db <= tolSq) {
      data[i + 3] = 0;
    }
  }
}

/**
 * Returns a transparent-background canvas copy of `logo` when `removeLogoBg` is enabled,
 * or the original `logo` reference otherwise.
 */
export function processLogoImage(
  logo: any,
  removeLogoBg: boolean | undefined,
  targetHex: string | undefined,
  tolerance: number | undefined
): AnyCanvas | any {
  if (!logo || !removeLogoBg) return logo;

  const rawW = Number(logo.naturalWidth || logo.width || 0);
  const rawH = Number(logo.naturalHeight || logo.height || 0);
  if (rawW <= 0 || rawH <= 0) return logo;

  const scale = Math.min(1, MAX_LOGO_PROCESS_DIM / Math.max(rawW, rawH));
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));

  const workCanvas = createCanvas(w, h);
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true }) as AnyCanvasContext | null;
  if (!ctx || typeof ctx.drawImage !== 'function') return logo;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(logo, 0, 0, w, h);

  if (typeof ctx.getImageData === 'function' && typeof ctx.putImageData === 'function') {
    const imgData = ctx.getImageData(0, 0, w, h);
    if (imgData?.data && imgData.data.length === w * h * 4) {
      stripLogoBackgroundPixels(imgData.data, targetHex || '#ffffff', tolerance ?? 30);
      ctx.putImageData(imgData, 0, 0);
      return workCanvas;
    }
  }

  return logo;
}
