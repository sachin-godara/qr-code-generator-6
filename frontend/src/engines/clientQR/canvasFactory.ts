/**
 * Unified Canvas Factory for DOM (HTMLCanvasElement) and Web Worker (OffscreenCanvas).
 * Enables QR rendering algorithms to run identically in main thread and background workers.
 */

export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
export type AnyCanvasContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | any;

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
 * Converts any canvas (DOM or Offscreen) to a Blob.
 */
export async function canvasToBlob(canvas: AnyCanvas, mimeType = 'image/png'): Promise<Blob> {
  if ('convertToBlob' in canvas && typeof (canvas as any).convertToBlob === 'function') {
    return await (canvas as OffscreenCanvas).convertToBlob({ type: mimeType });
  }

  if ('toBlob' in canvas && typeof (canvas as any).toBlob === 'function') {
    return new Promise<Blob>((resolve, reject) => {
      (canvas as HTMLCanvasElement).toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('HTMLCanvasElement.toBlob returned null'));
        }
      }, mimeType);
    });
  }

  throw new Error('Canvas does not support blob conversion in this environment');
}
