import type { QRSettings } from '@/types/qr';
import { resolveLogoPayload } from './qrApi';
import { isOffscreenCanvasSupported, canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { buildCanvasQRConfig, renderQRFromSettings, generateGifBytesFromBase, loadImageAsync } from '@/engines/clientQR';
import { ensureClientFontLoaded, rasterizeLogoHalftoneMaskDataUrl } from '@/engines/clientQR/halftoneMaskRasterizer';
import {
  buildPureVectorQrSvg,
  buildPureVectorPdfBytes,
  buildHybridRasterPdfBytes,
  canBuildClientPureVectorSvg,
  isMosaicVectorEligible,
  isSvgDataUrl,
  resolvePdfFontAssetPath,
  sanitizeSvgFragment,
  type SanitizedSvgFragment,
} from '@/engines/clientQR/vector';
import {
  blobToUint8Array,
  buildHybridSvgMarkup,
  readPngDimensions,
  wrapPngBytesInHybridSvg,
} from '@/utils/pngDimensions';
import { yieldToMain } from '@/utils/yieldToMain';
import type { BatchWorkerItemInput } from '@/workers/qrExportWorker';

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

export interface BatchProgressCallback {
  (current: number, total: number): void;
}

export interface ExportQROptions {
  targetSize: number;
  noStretching?: boolean;
  onProgress?: ExportProgressCallback;
}

export interface ExportBatchOptions {
  targetSize: number;
  noStretching?: boolean;
  onProgress?: BatchProgressCallback;
}

export interface ZipEntryBytes {
  filename: string;
  data: Uint8Array;
}

export function stripAnimationForStaticExport(settings: QRSettings): QRSettings {
  if (!settings.animation_style || settings.animation_style === 'none') {
    return settings;
  }
  return {
    ...settings,
    animation_style: 'none',
  };
}

async function resolveExportMediaAssets(
  settings: QRSettings,
  targetSize: number
): Promise<{ logoDataUrl: string | null; halftoneMaskDataUrl: string | null }> {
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
        size: Math.min(1024, Math.max(600, Math.round((targetSize || 1024) * 0.75))),
      });
    } catch (e) {
      console.warn('[qrExportService] Halftone logo mask resolution error:', e);
    }
  }

  return { logoDataUrl, halftoneMaskDataUrl };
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
  try {
    if (res.canvas.width <= 0 || res.canvas.height <= 0) {
      throw new Error(`Invalid canvas dimensions (${res.canvas.width}x${res.canvas.height})`);
    }
    if (mode === 'gif') {
      const cfg = buildCanvasQRConfig(settings, { targetSize: hasTarget ? targetSize : undefined, noStretching });
      const bytes = generateGifBytesFromBase(res.canvas, cfg, { numFrames: 20, onProgress });
      return new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' });
    }
    onProgress?.(80, `Encoding PNG...`);
    return await canvasToBlob(res.canvas, 'image/png');
  } finally {
    res.canvas.width = 0;
    res.canvas.height = 0;
  }
}

async function runWorkerExportJob(
  settings: QRSettings,
  options: ExportQROptions,
  mode: 'png' | 'gif'
): Promise<Blob> {
  const { targetSize, noStretching, onProgress } = options;
  const effectiveSettings = mode === 'png' ? stripAnimationForStaticExport(settings) : settings;
  const { logoDataUrl, halftoneMaskDataUrl } = await resolveExportMediaAssets(effectiveSettings, targetSize);

  const canUseWorker = typeof Worker !== 'undefined' && isOffscreenCanvasSupported();
  if (!canUseWorker) {
    console.info('[qrExportService] OffscreenCanvas not supported, running on main thread fallback');
    return await renderOnMainThread(effectiveSettings, targetSize, noStretching, mode, onProgress);
  }

  return new Promise<Blob>((resolve, reject) => {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let worker: Worker;
    try {
      worker = getWorker();
    } catch (workerErr) {
      console.warn('[qrExportService] Failed to spawn worker, using fallback:', workerErr);
      renderOnMainThread(effectiveSettings, targetSize, noStretching, mode, onProgress)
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
        if (!data.blob || data.blob.size <= 0) {
          reject(new Error('Export worker returned an empty blob'));
          return;
        }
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
        const blob = await renderOnMainThread(effectiveSettings, targetSize, noStretching, mode, onProgress);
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
      settings: effectiveSettings,
      targetSize,
      noStretching,
      logoDataUrl,
      halftoneMaskDataUrl,
    });
  });
}

async function renderBatchOnMainThread(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  targetSize: number,
  noStretching: boolean | undefined,
  onProgress?: BatchProgressCallback
): Promise<ZipEntryBytes[]> {
  const staticSettings = stripAnimationForStaticExport(settings);
  const zipEntries: ZipEntryBytes[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.(i + 1, items.length);
    await yieldToMain();

    const res = await renderQRFromSettings(
      {
        ...staticSettings,
        contentData: item.data,
      },
      { targetSize: targetSize > 0 ? targetSize : undefined, noStretching }
    );
    try {
      const blob = await canvasToBlob(res.canvas, 'image/png');
      const buf = await blobToUint8Array(blob);
      const baseName = item.filename || `QR_Item_${String(i + 1).padStart(3, '0')}`;
      zipEntries.push({
        filename: baseName.toLowerCase().endsWith('.png') ? baseName : `${baseName}.png`,
        data: buf,
      });
    } finally {
      res.canvas.width = 0;
      res.canvas.height = 0;
    }
  }

  return zipEntries;
}

export async function exportHighResQR(
  settings: QRSettings,
  options: ExportQROptions
): Promise<Blob> {
  return runWorkerExportJob(settings, options, 'png');
}

export async function exportHybridSVG(
  settings: QRSettings,
  options: ExportQROptions
): Promise<Blob> {
  const safeSize = Math.max(2048, options.targetSize || 2048);
  const pngBlob = await exportHighResQR(settings, {
    ...options,
    targetSize: safeSize,
  });
  options.onProgress?.(92, 'Wrapping high-resolution SVG container...');
  const pngBytes = await blobToUint8Array(pngBlob);
  return wrapPngBytesInHybridSvg(pngBytes);
}

const fontBytesCache = new Map<string, ArrayBuffer>();

async function prefetchStudioFontBuffers(settings: QRSettings): Promise<Record<string, ArrayBuffer>> {
  const result: Record<string, ArrayBuffer> = {};
  if (typeof fetch !== 'function') return result;

  const fontNames = new Set<string>();
  const effectiveFont = settings.font_name || (settings as any).frame_font || 'Outfit (Modern)';
  if (settings.text_style && settings.text_style !== 'none') {
    fontNames.add(effectiveFont);
  }
  if (settings.halftone_mask_type === 'monogram' && settings.halftone_monogram_text?.trim()) {
    fontNames.add(settings.halftone_monogram_font || effectiveFont);
  }

  for (const name of fontNames) {
    const { family, path } = resolvePdfFontAssetPath(name);
    if (fontBytesCache.has(family)) {
      result[family] = fontBytesCache.get(family)!;
      continue;
    }
    try {
      // Only fetch local app asset paths cleanly (never trigger API calls during tests if fetch fails)
      if (typeof window === 'undefined' || !window.location?.origin || window.location.origin === 'null') {
        continue;
      }
      const resp = await fetch(`${window.location.origin}${path}`);
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        if (buf.byteLength > 100) {
          fontBytesCache.set(family, buf);
          result[family] = buf;
        }
      }
    } catch {
      // Graceful fallback to embedded Helvetica-Bold when local font fetch unavailable
    }
  }
  return result;
}

function toTypedBlob(bytes: Uint8Array, mimeType: string): Blob {
  const exactBuffer =
    bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? (bytes.buffer as ArrayBuffer)
      : (bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  return new Blob([exactBuffer], { type: mimeType });
}

function toSvgBlob(svgBytes: Uint8Array): Blob {
  return toTypedBlob(svgBytes, 'image/svg+xml;charset=utf-8');
}

function toPdfBlob(pdfBytes: Uint8Array): Blob {
  return toTypedBlob(pdfBytes, 'application/pdf');
}

function preSanitizeUploadedSvgLogo(settings: QRSettings): SanitizedSvgFragment | null {
  const rawLogo = settings.logo_image || (settings as any).custom_logo;
  if (rawLogo && isSvgDataUrl(rawLogo)) {
    return sanitizeSvgFragment(rawLogo, { prefix: 'up_' });
  }
  return null;
}

async function renderBatchPureSvgOnMainThread(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  preSanitizedLogo: SanitizedSvgFragment | null,
  halftoneMaskImage: any,
  onProgress?: BatchProgressCallback
): Promise<ZipEntryBytes[]> {
  const staticSettings = stripAnimationForStaticExport(settings);
  const zipEntries: ZipEntryBytes[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.(i + 1, items.length);
    await yieldToMain();

    const { svgBytes } = buildPureVectorQrSvg(
      {
        ...staticSettings,
        contentData: item.data,
      },
      { preSanitizedLogo, halftoneMaskImage }
    );
    const baseName = item.filename || `QR_Item_${String(i + 1).padStart(3, '0')}`;
    const stem = baseName.replace(/\.(png|svg)$/i, '');
    zipEntries.push({
      filename: `${stem}.svg`,
      data: svgBytes,
    });
  }

  return zipEntries;
}

function normalizeBatchEntryFilename(
  baseName: string | undefined,
  ext: 'png' | 'svg' | 'pdf'
): string {
  const name = baseName || 'QR_Item';
  const suffix = `.${ext}`;
  return name.toLowerCase().endsWith(suffix)
    ? name
    : `${name.replace(/\.(png|svg|pdf)$/i, '')}${suffix}`;
}

function runWorkerBatchJob(
  items: BatchWorkerItemInput[],
  ext: 'png' | 'svg' | 'pdf',
  buildPayload: (jobId: string) => Record<string, unknown>,
  onProgress: BatchProgressCallback | undefined,
  runMainThreadFallback: () => Promise<ZipEntryBytes[]>
): Promise<ZipEntryBytes[]> {
  return new Promise<ZipEntryBytes[]>((resolve, reject) => {
    const jobId = `batch_${ext}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let worker: Worker;
    try {
      worker = getWorker();
    } catch (workerErr) {
      console.warn('[qrExportService] Failed to spawn batch worker, using main-thread fallback:', workerErr);
      runMainThreadFallback().then(resolve).catch(reject);
      return;
    }

    const timeout = setTimeout(() => {
      cleanup();
      try {
        worker.terminate();
      } catch { }
      workerInstance = null;
      reject(new Error(`Batch export timed out after 120 seconds (${items.length} items)`));
    }, 120000);

    const handleMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data) return;
      if (data.jobId && data.jobId !== jobId) return;

      if (data.type === 'BATCH_PROGRESS') {
        onProgress?.(data.current, data.total);
      } else if (data.type === 'BATCH_SUCCESS') {
        cleanup();
        const entries = (data.entries as Array<{ filename: string; buffer: ArrayBuffer }>).map((entry) => ({
          filename: normalizeBatchEntryFilename(entry.filename, ext),
          data: new Uint8Array(entry.buffer),
        }));
        resolve(entries);
      } else if (data.type === 'ERROR') {
        cleanup();
        reject(new Error(data.error || 'Worker batch export error'));
      }
    };

    const handleError = async (err: ErrorEvent) => {
      cleanup();
      try { worker.terminate(); } catch { }
      workerInstance = null;
      try {
        console.warn('[qrExportService] Batch worker failed, falling back to main-thread:', err.message);
        const entries = await runMainThreadFallback();
        resolve(entries);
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
    worker.postMessage(buildPayload(jobId));
  });
}

async function preparePureSvgSharedAssets(settings: QRSettings): Promise<{
  effectiveSettings: QRSettings;
  preSanitizedLogo: SanitizedSvgFragment | null;
  halftoneMaskDataUrl: string | null;
  halftoneMaskImage: any;
}> {
  const effectiveSettings = stripAnimationForStaticExport(settings);
  const effectiveFont = effectiveSettings.font_name || (effectiveSettings as any).frame_font || 'Outfit (Modern)';
  if (effectiveSettings.text_style && effectiveSettings.text_style !== 'none') {
    await ensureClientFontLoaded(effectiveFont);
  }
  if (effectiveSettings.halftone_mask_type === 'monogram' && effectiveSettings.halftone_monogram_text?.trim()) {
    await ensureClientFontLoaded(effectiveSettings.halftone_monogram_font || effectiveFont);
  }

  const preSanitizedLogo = preSanitizeUploadedSvgLogo(effectiveSettings);
  let halftoneMaskDataUrl: string | null = null;
  let halftoneMaskImage: any = null;
  if (
    isMosaicVectorEligible(effectiveSettings) &&
    effectiveSettings.halftone_mask_type === 'logo' &&
    effectiveSettings.halftone_logo_name &&
    effectiveSettings.halftone_logo_name !== 'None'
  ) {
    try {
      const prelim = buildCanvasQRConfig(effectiveSettings);
      halftoneMaskDataUrl = await rasterizeLogoHalftoneMaskDataUrl({
        logoName: effectiveSettings.halftone_logo_name,
        style: effectiveSettings.halftone_mask_style,
        colorMode: effectiveSettings.halftone_mask_color_mode,
        customColor: effectiveSettings.halftone_mask_color,
        dotsColor: prelim.dotsColor,
        backColor: prelim.bgColor,
        maskScale: effectiveSettings.halftone_mask_scale ?? 1.0,
        size: 600,
      });
      if (halftoneMaskDataUrl && typeof Image !== 'undefined') {
        halftoneMaskImage = await loadImageAsync(halftoneMaskDataUrl);
      }
    } catch (e) {
      console.warn('[qrExportService] Pure SVG mosaic mask resolution warning:', e);
    }
  }
  return { effectiveSettings, preSanitizedLogo, halftoneMaskDataUrl, halftoneMaskImage };
}

export async function exportPureVectorSVG(
  settings: QRSettings,
  options?: { onProgress?: (percent: number, stage: string) => void }
): Promise<Blob> {
  if (!canBuildClientPureVectorSvg(settings)) {
    throw new Error('Settings are not eligible for client pure-vector SVG export');
  }
  options?.onProgress?.(25, 'Preparing vector resources...');
  const { effectiveSettings, preSanitizedLogo, halftoneMaskImage } =
    await preparePureSvgSharedAssets(settings);
  options?.onProgress?.(60, 'Building pure-vector SVG...');
  const { svgBytes } = buildPureVectorQrSvg(effectiveSettings, {
    preSanitizedLogo,
    halftoneMaskImage,
  });
  options?.onProgress?.(100, 'Download ready!');
  return toSvgBlob(svgBytes);
}

export async function exportBatchPureVectorSVGBuffers(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  options: Omit<ExportBatchOptions, 'targetSize'>
): Promise<ZipEntryBytes[]> {
  if (!canBuildClientPureVectorSvg(settings)) {
    throw new Error('Settings are not eligible for client pure-vector SVG batch export');
  }
  const {
    effectiveSettings,
    preSanitizedLogo,
    halftoneMaskDataUrl,
    halftoneMaskImage,
  } = await preparePureSvgSharedAssets(settings);
  const { onProgress } = options;

  const isMosaic = isMosaicVectorEligible(effectiveSettings);
  const needsMainThreadForMosaic = isMosaic && !isOffscreenCanvasSupported();
  if (typeof Worker === 'undefined' || needsMainThreadForMosaic) {
    return renderBatchPureSvgOnMainThread(
      effectiveSettings,
      items,
      preSanitizedLogo,
      halftoneMaskImage,
      onProgress
    );
  }

  return runWorkerBatchJob(
    items,
    'svg',
    (jobId) => ({
      jobId,
      type: 'RENDER_BATCH_PURE_SVG',
      items,
      settings: effectiveSettings,
      preSanitizedLogo,
      halftoneMaskDataUrl,
    }),
    onProgress,
    () =>
      renderBatchPureSvgOnMainThread(
        effectiveSettings,
        items,
        preSanitizedLogo,
        halftoneMaskImage,
        onProgress
      )
  );
}

export async function exportBatchPNGBuffers(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  options: ExportBatchOptions
): Promise<ZipEntryBytes[]> {
  const { targetSize, noStretching, onProgress } = options;
  const effectiveSettings = stripAnimationForStaticExport(settings);
  const { logoDataUrl, halftoneMaskDataUrl } = await resolveExportMediaAssets(effectiveSettings, targetSize);

  const canUseWorker = typeof Worker !== 'undefined' && isOffscreenCanvasSupported();
  if (!canUseWorker) {
    return await renderBatchOnMainThread(effectiveSettings, items, targetSize, noStretching, onProgress);
  }

  return runWorkerBatchJob(
    items,
    'png',
    (jobId) => ({
      jobId,
      type: 'RENDER_BATCH_PNG',
      items,
      settings: effectiveSettings,
      targetSize,
      noStretching,
      logoDataUrl,
      halftoneMaskDataUrl,
    }),
    onProgress,
    () => renderBatchOnMainThread(effectiveSettings, items, targetSize, noStretching, onProgress)
  );
}

export async function exportBatchHybridSVGBuffers(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  options: ExportBatchOptions
): Promise<ZipEntryBytes[]> {
  const safeSize = Math.max(2048, options.targetSize || 2048);
  const pngEntries = await exportBatchPNGBuffers(settings, items, {
    ...options,
    targetSize: safeSize,
  });
  const encoder = new TextEncoder();
  return pngEntries.map((entry) => {
    const stem = entry.filename.replace(/\.png$/i, '');
    const svgMarkup = buildHybridSvgMarkup(entry.data);
    return {
      filename: `${stem}.svg`,
      data: encoder.encode(svgMarkup),
    };
  });
}

async function renderBatchPurePdfOnMainThread(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  preSanitizedLogo: SanitizedSvgFragment | null,
  halftoneMaskImage: any,
  fontBuffers: Record<string, ArrayBuffer>,
  onProgress?: BatchProgressCallback
): Promise<ZipEntryBytes[]> {
  const staticSettings = stripAnimationForStaticExport(settings);
  const zipEntries: ZipEntryBytes[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.(i + 1, items.length);
    await yieldToMain();

    const pdfBytes = await buildPureVectorPdfBytes(
      {
        ...staticSettings,
        contentData: item.data,
      },
      { preSanitizedLogo, halftoneMaskImage, fontBuffers }
    );
    const baseName = item.filename || `QR_Item_${String(i + 1).padStart(3, '0')}`;
    const stem = baseName.replace(/\.(png|svg|pdf)$/i, '');
    zipEntries.push({
      filename: `${stem}.pdf`,
      data: pdfBytes,
    });
  }

  return zipEntries;
}

export async function exportPureVectorPDF(
  settings: QRSettings,
  options?: { onProgress?: (percent: number, stage: string) => void }
): Promise<Blob> {
  if (!canBuildClientPureVectorSvg(settings)) {
    throw new Error('Settings are not eligible for client pure-vector PDF export');
  }
  options?.onProgress?.(20, 'Preparing vector PDF resources...');
  const { effectiveSettings, preSanitizedLogo, halftoneMaskImage } =
    await preparePureSvgSharedAssets(settings);
  const fontBuffers = await prefetchStudioFontBuffers(effectiveSettings);
  options?.onProgress?.(65, 'Generating native vector PDF...');
  const pdfBytes = await buildPureVectorPdfBytes(effectiveSettings, {
    preSanitizedLogo,
    halftoneMaskImage,
    fontBuffers,
  });
  options?.onProgress?.(100, 'Download ready!');
  return toPdfBlob(pdfBytes);
}

export async function exportHybridPDF(
  settings: QRSettings,
  options: ExportQROptions
): Promise<Blob> {
  const safeSize = Math.max(2048, options.targetSize || 2048);
  const pngBlob = await exportHighResQR(settings, {
    ...options,
    targetSize: safeSize,
  });
  options.onProgress?.(92, 'Embedding 300 DPI print document...');
  const pngBytes = await blobToUint8Array(pngBlob);
  const { width, height } = readPngDimensions(pngBytes);
  const pdfBytes = await buildHybridRasterPdfBytes(pngBytes, width, height, 'image/png', 300);
  options.onProgress?.(100, 'Download ready!');
  return toPdfBlob(pdfBytes);
}

export async function exportBatchPureVectorPDFBuffers(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  options: Omit<ExportBatchOptions, 'targetSize'>
): Promise<ZipEntryBytes[]> {
  if (!canBuildClientPureVectorSvg(settings)) {
    throw new Error('Settings are not eligible for client pure-vector PDF batch export');
  }
  const {
    effectiveSettings,
    preSanitizedLogo,
    halftoneMaskDataUrl,
    halftoneMaskImage,
  } = await preparePureSvgSharedAssets(settings);
  const fontBuffers = await prefetchStudioFontBuffers(effectiveSettings);
  const { onProgress } = options;

  const isMosaic = isMosaicVectorEligible(effectiveSettings);
  const needsMainThreadForMosaic = isMosaic && !isOffscreenCanvasSupported();
  if (typeof Worker === 'undefined' || needsMainThreadForMosaic) {
    return renderBatchPurePdfOnMainThread(
      effectiveSettings,
      items,
      preSanitizedLogo,
      halftoneMaskImage,
      fontBuffers,
      onProgress
    );
  }

  return runWorkerBatchJob(
    items,
    'pdf',
    (jobId) => ({
      jobId,
      type: 'RENDER_BATCH_PURE_PDF',
      items,
      settings: effectiveSettings,
      preSanitizedLogo,
      halftoneMaskDataUrl,
      fontBuffers,
    }),
    onProgress,
    () =>
      renderBatchPurePdfOnMainThread(
        effectiveSettings,
        items,
        preSanitizedLogo,
        halftoneMaskImage,
        fontBuffers,
        onProgress
      )
  );
}

export async function exportBatchHybridPDFBuffers(
  settings: QRSettings,
  items: BatchWorkerItemInput[],
  options: ExportBatchOptions
): Promise<ZipEntryBytes[]> {
  const safeSize = Math.max(2048, options.targetSize || 2048);
  const pngEntries = await exportBatchPNGBuffers(settings, items, {
    ...options,
    targetSize: safeSize,
  });

  const out: ZipEntryBytes[] = [];
  for (let i = 0; i < pngEntries.length; i++) {
    const entry = pngEntries[i];
    await yieldToMain();
    const { width, height } = readPngDimensions(entry.data);
    const pdfBytes = await buildHybridRasterPdfBytes(entry.data, width, height, 'image/png', 300);
    const stem = entry.filename.replace(/\.(png|svg|pdf)$/i, '');
    out.push({
      filename: `${stem}.pdf`,
      data: pdfBytes,
    });
  }
  return out;
}

export async function exportAnimatedGIF(
  settings: QRSettings,
  options: ExportQROptions
): Promise<Blob> {
  const safeSize = Math.min(1024, Math.max(320, Math.round(options.targetSize || 560)));
  return runWorkerExportJob(settings, { ...options, targetSize: safeSize }, 'gif');
}
