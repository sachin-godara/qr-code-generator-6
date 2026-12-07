import type { QRSettings } from '@/types/qr';
import { resolveLogoPayload } from './qrApi';
import { isOffscreenCanvasSupported, canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { buildCanvasQRConfig, renderQRFromSettings, generateGifBytesFromBase } from '@/engines/clientQR';
import { rasterizeLogoHalftoneMaskDataUrl } from '@/engines/clientQR/halftoneMaskRasterizer';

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
async function renderOnMainThread(
  settings: QRSettings,
  targetSize: number,
  noStretching: boolean | undefined,
  mode: 'png' | 'gif',
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const hasTarget = targetSize > 0;
  onProgress?.(30, hasTarget ? `Rendering ${targetSize}px on device...` : 'Rendering native resolution on device...');
  const res = await renderQRFromSettings(settings, { targetSize: hasTarget ? targetSize : undefined, noStretching });
  if (mode === 'gif') {
    const cfg = buildCanvasQRConfig(settings, { targetSize: hasTarget ? targetSize : undefined, noStretching });
    const bytes = generateGifBytesFromBase(res.canvas, cfg, { numFrames: 20, onProgress });
    return new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' });
  }
  onProgress?.(80, `Encoding PNG...`);
  return await canvasToBlob(res.canvas, 'image/png');
}

async function runWorkerExportJob(
  settings: QRSettings,
  options: ExportQROptions,
  mode: 'png' | 'gif'
): Promise<Blob> {
  const { targetSize, noStretching, onProgress } = options;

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

  let halftoneMaskDataUrl: string | null = null;
  if (
    settings.halftone_mask_type === 'logo' &&
    settings.halftone_logo_name &&
    settings.halftone_logo_name !== 'None'
  ) {
    try {
      const prelim = buildCanvasQRConfig(settings);
      halftoneMaskDataUrl = await rasterizeLogoHalftoneMaskDataUrl({
        logoName: settings.halftone_logo_name,
        style: settings.halftone_mask_style,
        colorMode: settings.halftone_mask_color_mode,
        customColor: settings.halftone_mask_color,
        dotsColor: prelim.dotsColor,
        backColor: prelim.bgColor,
        maskScale: settings.halftone_mask_scale ?? 1.0,
        size: Math.min(1024, Math.max(600, Math.round(targetSize * 0.75))),
      });
    } catch (e) {
      console.warn('[qrExportService] Halftone logo mask resolution error:', e);
    }
  }

  const canUseWorker = typeof Worker !== 'undefined' && isOffscreenCanvasSupported();
  if (!canUseWorker) {
    console.info('[qrExportService] OffscreenCanvas not supported, running on main thread fallback');
    return await renderOnMainThread(settings, targetSize, noStretching, mode, onProgress);
  }

  return new Promise<Blob>((resolve, reject) => {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let worker: Worker;
    try {
      worker = getWorker();
    } catch (workerErr) {
      console.warn('[qrExportService] Failed to spawn worker, using fallback:', workerErr);
      renderOnMainThread(settings, targetSize, noStretching, mode, onProgress)
        .then(resolve)
        .catch(reject);
      return;
    }

    const timeout = setTimeout(() => {
      cleanup();
      try {
        worker.terminate();
      } catch { }
      workerInstance = null;
      reject(new Error(`Export timed out after 45 seconds for ${targetSize}px`));
    }, 45000);

    const handleMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data) return;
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
      try {
        console.warn('[qrExportService] Worker failed, falling back to main-thread render:', err.message);
        const blob = await renderOnMainThread(settings, targetSize, noStretching, mode, onProgress);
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
      type: mode === 'gif' ? 'RENDER_GIF_EXPORT' : 'RENDER_EXPORT',
      settings,
      targetSize,
      noStretching,
      logoDataUrl,
      halftoneMaskDataUrl,
    });
  });
}

export async function exportHighResQR(
  settings: QRSettings,
  options: ExportQROptions
): Promise<Blob> {
  return runWorkerExportJob(settings, options, 'png');
}

export async function exportAnimatedGIF(
  settings: QRSettings,
  options: ExportQROptions
): Promise<Blob> {
  const safeSize = Math.min(1024, Math.max(320, Math.round(options.targetSize || 560)));
  return runWorkerExportJob(settings, { ...options, targetSize: safeSize }, 'gif');
}

