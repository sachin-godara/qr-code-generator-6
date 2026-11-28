import type { QRSettings } from '@/types/qr';
import { resolveLogoPayload } from './qrApi';
import { isOffscreenCanvasSupported, canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { renderQRFromSettings } from '@/engines/clientQR';

let workerInstance: Worker | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

function resetIdleTimer() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (workerInstance) {
      try {
        workerInstance.terminate();
      } catch { }
      workerInstance = null;
      console.info('[qrExportService] Worker terminated after 60s idle');
    }
  }, 60000);
}

function getWorker(): Worker {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL('../workers/qrExportWorker.ts', import.meta.url),
      { type: 'module' }
    );
  }
  return workerInstance;
}

export interface ExportProgressCallback {
  (percent: number, stage: string): void;
}

export interface ExportQROptions {
  targetSize: number;
  noStretching?: boolean;
  onProgress?: ExportProgressCallback;
}

/**
 * High-performance, non-blocking client export:
 * Delegates 1K, 2K, 4K, and 8K rendering and PNG compression to a background Web Worker (OffscreenCanvas).
 * Keeps the main UI thread at 60 FPS without dropping frames or freezing animations.
 */
export async function exportHighResQR(
  settings: QRSettings,
  options: ExportQROptions
): Promise<Blob> {
  const { targetSize, noStretching, onProgress } = options;

  // Resolve logo payload data URL if applicable
  let logoDataUrl: string | null = null;
  const hasLogo = (settings.preset_logo && settings.preset_logo !== 'None') || Boolean(settings.logo_image);
  if (hasLogo) {
    try {
      const payload = await resolveLogoPayload(settings);
      if (payload.logo_image) {
        logoDataUrl = payload.logo_image;
      }
    } catch (e) {
      console.warn('[qrExportService] Logo payload resolution error:', e);
    }
  }

  // Fallback to main-thread rendering if Web Worker or OffscreenCanvas is unavailable
  const canUseWorker = typeof Worker !== 'undefined' && isOffscreenCanvasSupported();
  if (!canUseWorker) {
    console.info('[qrExportService] OffscreenCanvas not supported, running on main thread fallback');
    onProgress?.(30, `Rendering ${targetSize}px on device...`);
    const res = await renderQRFromSettings(settings, { targetSize, noStretching });
    onProgress?.(80, `Encoding PNG...`);
    return await canvasToBlob(res.canvas, 'image/png');
  }

  return new Promise<Blob>((resolve, reject) => {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let worker: Worker;
    try {
      worker = getWorker();
    } catch (workerErr) {
      console.warn('[qrExportService] Failed to spawn worker, using fallback:', workerErr);
      renderQRFromSettings(settings, { targetSize, noStretching })
        .then((res) => canvasToBlob(res.canvas, 'image/png'))
        .then(resolve)
        .catch(reject);
      return;
    }

    const timeout = setTimeout(() => {
      cleanup();
      // Re-create worker instance if it hung
      try {
        worker.terminate();
      } catch { }
      workerInstance = null;
      reject(new Error(`Export timed out after 45 seconds for ${targetSize}px`));
    }, 45000);

    const handleMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data) return;

      // Filter by jobId to avoid cross-talk with other jobs
      if (data.jobId && data.jobId !== jobId) return;

      if (data.type === 'PROGRESS') {
        onProgress?.(data.percent, data.stage);
      } else if (data.type === 'SUCCESS') {
        cleanup();
        onProgress?.(100, `Download ready!`);
        resolve(data.blob);
      } else if (data.type === 'ERROR') {
        cleanup();
        reject(new Error(data.error || 'Worker export error'));
      }
    };

    const handleError = async (err: ErrorEvent) => {
      cleanup();
      try { worker.terminate(); } catch { }
      workerInstance = null;
      // Fall back to main-thread render
      try {
        console.warn('[qrExportService] Worker failed, falling back to main-thread render:', err.message);
        const res = await renderQRFromSettings(settings, { targetSize, noStretching });
        const blob = await canvasToBlob(res.canvas, 'image/png');
        resolve(blob);
      } catch (fallbackErr) {
        reject(fallbackErr);
      }
    };

    function cleanup() {
      clearTimeout(timeout);
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      resetIdleTimer();
    }

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    onProgress?.(10, `Dispatching to background worker...`);
    worker.postMessage({
      jobId,
      type: 'RENDER_EXPORT',
      settings,
      targetSize,
      noStretching,
      logoDataUrl,
    });
  });
}

