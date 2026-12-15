/**
 * Unified Canvas Factory for DOM (HTMLCanvasElement) and Web Worker (OffscreenCanvas).
 * Enables QR rendering algorithms to run identically in main thread and background workers.
 */

export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas | any;
export type AnyCanvasContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | any;

export interface SvgRecorderCanvasFactory {
  createRecorderCanvas: (width: number, height: number) => AnyCanvas;
}

let activeSvgRecorderFactory: SvgRecorderCanvasFactory | null = null;

/**
 * Executes `fn` with a scoped SVG recorder canvas factory active.
 * Frames and silhouette engines calling `createCanvas(w, h)` for outer surfaces (>16px)
 * automatically record vector SVG paths instead of raster pixels, while 10x10 text-measurement
 * probe canvases continue using real 2D contexts for exact `measureText()` metrics.
 */
export function withSvgCanvasRecorder<T>(
  factory: SvgRecorderCanvasFactory,
  fn: () => T
): T {
  const prev = activeSvgRecorderFactory;
  activeSvgRecorderFactory = factory;
  try {
    return fn();
  } finally {
    activeSvgRecorderFactory = prev;
  }
}

/**
 * Verifies both OffscreenCanvas availability and actual 2D context creation,
 * preventing worker crashes on mobile browsers (e.g., iOS 16.x Safari) where
 * OffscreenCanvas exists without 2D support.
 */
export function isOffscreenCanvasSupported(): boolean {
  if (typeof OffscreenCanvas === 'undefined') {
    return false;
  }
  try {
    return Boolean(new OffscreenCanvas(1, 1).getContext('2d'));
  } catch {
    return false;
  }
}

/**
 * Creates an HTMLCanvasElement in DOM environments (main thread for instant preview & toDataURL),
 * or an OffscreenCanvas in Web Worker / background environments.
 */
export function createCanvas(width: number, height: number, forceOffscreen = false): AnyCanvas {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));

  if (activeSvgRecorderFactory && !forceOffscreen) {
    return activeSvgRecorderFactory.createRecorderCanvas(w, h);
  }

  // If running in a Web Worker (document is undefined) or explicitly requested
  if (forceOffscreen || typeof document === 'undefined') {
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(w, h);
    }
  }

  // If running in the main DOM thread, prefer standard canvas for synchronous toDataURL() preview
  if (typeof document !== 'undefined' && document.createElement) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  // Fallback to OffscreenCanvas if available
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }

  throw new Error('Canvas is not supported in this runtime environment.');
}

/**
 * Detects Apple iOS / iPadOS WebKit browsers where canvas area is capped (~16.7M px, ~4096x4096).
 */
export function isAppleMobileWebKit(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iP(hone|ad|od)/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  return isIOS;
}

export function getRecommendedMaxClientCanvasPx(): number {
  return isAppleMobileWebKit() ? 4096 : 8192;
}

/**
 * Converts any canvas (DOM or Offscreen) to a non-empty Blob.
 */
export async function canvasToBlob(canvas: AnyCanvas, mimeType = 'image/png'): Promise<Blob> {
  if ('convertToBlob' in canvas && typeof (canvas as any).convertToBlob === 'function') {
    const blob = await (canvas as OffscreenCanvas).convertToBlob({ type: mimeType });
    if (!blob || blob.size <= 0) {
      throw new Error('OffscreenCanvas.convertToBlob returned an empty blob');
    }
    return blob;
  }

  if ('toBlob' in canvas && typeof (canvas as any).toBlob === 'function') {
    return new Promise<Blob>((resolve, reject) => {
      (canvas as HTMLCanvasElement).toBlob((blob) => {
        if (blob && blob.size > 0) {
          resolve(blob);
        } else {
          reject(new Error('HTMLCanvasElement.toBlob returned null or empty blob'));
        }
      }, mimeType);
    });
  }

  throw new Error('Canvas does not support blob conversion in this environment');
}
