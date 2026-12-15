import type { QRSettings } from '@/types/qr';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { generateGifBytesFromBase } from '@/engines/clientQR/animationEngine';
import {
  buildPureVectorQrSvg,
  buildPureVectorPdfBytes,
  type SanitizedSvgFragment,
} from '@/engines/clientQR/vector';
import { resolveStudioFontSpec } from '@/data/studioFontManifest';

export interface BatchWorkerItemInput {
  data: string;
  filename?: string;
}

export interface BatchWorkerEntryOutput {
  filename: string;
  buffer: ArrayBuffer;
}

export type ExportWorkerRequest =
  | {
      jobId: string;
      type: 'RENDER_EXPORT' | 'RENDER_GIF_EXPORT';
      settings: QRSettings;
      targetSize: number;
      noStretching?: boolean;
      logoDataUrl?: string | null;
      halftoneMaskDataUrl?: string | null;
    }
  | {
      jobId: string;
      type: 'RENDER_BATCH_PNG';
      items: BatchWorkerItemInput[];
      settings: QRSettings;
      targetSize: number;
      noStretching?: boolean;
      logoDataUrl?: string | null;
      halftoneMaskDataUrl?: string | null;
    }
  | {
      jobId: string;
      type: 'RENDER_BATCH_PURE_SVG';
      items: BatchWorkerItemInput[];
      settings: QRSettings;
      preSanitizedLogo?: SanitizedSvgFragment | null;
      halftoneMaskDataUrl?: string | null;
      preSampledMosaicCellRgb?: { size: number; rgb: Uint8Array } | null;
    }
  | {
      jobId: string;
      type: 'RENDER_BATCH_PURE_PDF';
      items: BatchWorkerItemInput[];
      settings: QRSettings;
      preSanitizedLogo?: SanitizedSvgFragment | null;
      halftoneMaskDataUrl?: string | null;
      preSampledMosaicCellRgb?: { size: number; rgb: Uint8Array } | null;
      fontBuffers?: Record<string, ArrayBuffer>;
    };

export type ExportWorkerResponse =
  | { jobId: string; type: 'PROGRESS'; percent: number; stage: string }
  | { jobId: string; type: 'BATCH_PROGRESS'; current: number; total: number }
  | { jobId: string; type: 'SUCCESS'; blob: Blob; targetSize: number }
  | { jobId: string; type: 'BATCH_SUCCESS'; entries: BatchWorkerEntryOutput[] }
  | { jobId: string; type: 'ERROR'; error: string };

const workerFontLoadCache = new Map<string, Promise<void>>();

async function ensureWorkerFontLoaded(fontName: string): Promise<void> {
  if (typeof FontFace === 'undefined' || !(self as any).fonts) return;
  const spec = resolveStudioFontSpec(fontName);
  const cacheKey = spec.family.toLowerCase();

  const existing = workerFontLoadCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const loadPromise = (async () => {
    try {
      if ((self as any).fonts.check?.(`bold 16px "${spec.family}"`)) {
        return;
      }
      const origin =
        typeof self !== 'undefined' && self.location?.origin && self.location.origin !== 'null'
          ? self.location.origin
          : '';
      const fontFace = new FontFace(spec.family, `url(${origin}${spec.path})`, { weight: 'bold' });
      await fontFace.load();
      (self as any).fonts.add(fontFace);
      await (self as any).fonts.ready;
    } catch (err) {
      console.warn('[qrExportWorker] Could not load self-hosted font:', spec.family, err);
    }
  })();

  workerFontLoadCache.set(cacheKey, loadPromise);
  return loadPromise;
}

async function decodeWorkerBitmap(src: string | null | undefined, label: string): Promise<ImageBitmap | null> {
  if (!src) return null;
  try {
    const resp = await fetch(src);
    const blob = await resp.blob();
    return await createImageBitmap(blob);
  } catch (err) {
    console.warn(`[qrExportWorker] Could not decode ${label} bitmap:`, err);
    return null;
  }
}

async function prepareWorkerSharedResources(
  settings: QRSettings,
  logoDataUrl?: string | null,
  halftoneMaskDataUrl?: string | null,
  onFontProgress?: (effectiveFont: string) => void
) {
  const effectiveFont = settings.font_name || (settings as any).frame_font || 'Outfit (Modern)';
  const normalizedSettings: QRSettings = {
    ...settings,
    font_name: effectiveFont,
  };
  (normalizedSettings as any).frame_font = effectiveFont;

  if (
    (normalizedSettings.text_style && normalizedSettings.text_style !== 'none') ||
    normalizedSettings.animation_style === 'orbiting_seal'
  ) {
    onFontProgress?.(effectiveFont);
    await ensureWorkerFontLoaded(effectiveFont);
  }

  if (normalizedSettings.halftone_mask_type === 'monogram' && normalizedSettings.halftone_monogram_text?.trim()) {
    const monoFont = normalizedSettings.halftone_monogram_font || effectiveFont;
    await ensureWorkerFontLoaded(monoFont);
  }

  const [logoImage, bgImage, halftoneMaskImage] = await Promise.all([
    decodeWorkerBitmap(logoDataUrl, 'logo'),
    decodeWorkerBitmap(normalizedSettings.bg_image, 'bg_image'),
    decodeWorkerBitmap(halftoneMaskDataUrl, 'halftone_mask'),
  ]);

  return { normalizedSettings, logoImage, bgImage, halftoneMaskImage };
}

function releaseBitmaps(...bitmaps: Array<ImageBitmap | null | undefined>): void {
  for (const bmp of bitmaps) {
    if (bmp && typeof bmp.close === 'function') {
      try {
        bmp.close();
      } catch {
        // Ignore already-closed bitmaps
      }
    }
  }
}

self.onmessage = async (e: MessageEvent<ExportWorkerRequest>) => {
  const msg = e.data;
  if (!msg) return;

  if (msg.type === 'RENDER_BATCH_PURE_SVG' || msg.type === 'RENDER_BATCH_PURE_PDF') {
    const isPdf = msg.type === 'RENDER_BATCH_PURE_PDF';
    const {
      jobId,
      items,
      settings,
      preSanitizedLogo,
      halftoneMaskDataUrl,
      preSampledMosaicCellRgb,
    } = msg;
    const fontBuffers = isPdf ? msg.fontBuffers : undefined;
    let halftoneMaskImage: ImageBitmap | null = null;
    try {
      const prepared = await prepareWorkerSharedResources(settings, null, halftoneMaskDataUrl);
      const baseSettings = prepared.normalizedSettings;
      halftoneMaskImage = prepared.halftoneMaskImage;

      const entries: BatchWorkerEntryOutput[] = [];
      const transferables: ArrayBuffer[] = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        self.postMessage({
          jobId,
          type: 'BATCH_PROGRESS',
          current: i + 1,
          total: items.length,
        } as ExportWorkerResponse);

        const rowSettings: QRSettings = {
          ...baseSettings,
          contentData: item.data,
          animation_style: 'none',
        };
        const outBytes = isPdf
          ? await buildPureVectorPdfBytes(rowSettings, {
              preSanitizedLogo,
              halftoneMaskImage,
              preSampledMosaicCellRgb,
              fontBuffers,
            })
          : buildPureVectorQrSvg(rowSettings, {
              preSanitizedLogo,
              halftoneMaskImage,
              preSampledMosaicCellRgb,
            }).svgBytes;
        const buffer = outBytes.buffer.slice(
          outBytes.byteOffset,
          outBytes.byteOffset + outBytes.byteLength
        ) as ArrayBuffer;
        const baseName = item.filename || `QR_Item_${String(i + 1).padStart(3, '0')}`;
        entries.push({ filename: baseName, buffer });
        transferables.push(buffer);
      }

      self.postMessage(
        {
          jobId,
          type: 'BATCH_SUCCESS',
          entries,
        } as ExportWorkerResponse,
        transferables as any
      );
    } catch (err: any) {
      self.postMessage({
        jobId,
        type: 'ERROR',
        error: err?.message || String(err),
      } as ExportWorkerResponse);
    } finally {
      releaseBitmaps(halftoneMaskImage);
    }
    return;
  }

  if (msg.type === 'RENDER_BATCH_PNG') {
    const { jobId, items, settings, targetSize, noStretching, logoDataUrl, halftoneMaskDataUrl } = msg;
    let logoImage: ImageBitmap | null = null;
    let bgImage: ImageBitmap | null = null;
    let halftoneMaskImage: ImageBitmap | null = null;

    try {
      const prepared = await prepareWorkerSharedResources(settings, logoDataUrl, halftoneMaskDataUrl);
      const baseSettings = prepared.normalizedSettings;
      logoImage = prepared.logoImage;
      bgImage = prepared.bgImage;
      halftoneMaskImage = prepared.halftoneMaskImage;

      const entries: BatchWorkerEntryOutput[] = [];
      const transferables: ArrayBuffer[] = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        self.postMessage({
          jobId,
          type: 'BATCH_PROGRESS',
          current: i + 1,
          total: items.length,
        } as ExportWorkerResponse);

        const rowSettings: QRSettings = {
          ...baseSettings,
          contentData: item.data,
          animation_style: 'none',
        };
        const config = buildCanvasQRConfig(rowSettings, {
          logoImage,
          bgImage,
          halftoneMaskImage,
          targetSize: targetSize > 0 ? targetSize : undefined,
          noStretching,
        });

        const result = renderQRToCanvas(config);
        try {
          if (result.canvas.width <= 0 || result.canvas.height <= 0) {
            throw new Error(`Invalid canvas dimensions (${result.canvas.width}x${result.canvas.height})`);
          }
          const blob = await canvasToBlob(result.canvas, 'image/png');
          const buffer = await blob.arrayBuffer();
          const baseName = item.filename || `QR_Item_${String(i + 1).padStart(3, '0')}`;
          entries.push({ filename: baseName, buffer });
          transferables.push(buffer);
        } finally {
          result.canvas.width = 0;
          result.canvas.height = 0;
        }
      }

      self.postMessage(
        {
          jobId,
          type: 'BATCH_SUCCESS',
          entries,
        } as ExportWorkerResponse,
        transferables as any
      );
    } catch (err: any) {
      self.postMessage({
        jobId,
        type: 'ERROR',
        error: err?.message || String(err),
      } as ExportWorkerResponse);
    } finally {
      releaseBitmaps(logoImage, bgImage, halftoneMaskImage);
    }
    return;
  }

  if (msg.type !== 'RENDER_EXPORT' && msg.type !== 'RENDER_GIF_EXPORT') return;
  const { jobId, type, settings, targetSize, noStretching, logoDataUrl, halftoneMaskDataUrl } = msg;

  let logoImage: ImageBitmap | null = null;
  let bgImage: ImageBitmap | null = null;
  let halftoneMaskImage: ImageBitmap | null = null;

  try {
    const resLabel = targetSize > 0 ? `${targetSize}px` : 'native';
    self.postMessage({
      jobId,
      type: 'PROGRESS',
      percent: 15,
      stage: `Initializing ${resLabel} vector canvas...`,
    } as ExportWorkerResponse);

    const prepared = await prepareWorkerSharedResources(
      settings,
      logoDataUrl,
      halftoneMaskDataUrl,
      (effectiveFont) => {
        self.postMessage({
          jobId,
          type: 'PROGRESS',
          percent: 20,
          stage: `Loading frame typography (${effectiveFont})...`,
        } as ExportWorkerResponse);
      }
    );
    const normalizedSettings = prepared.normalizedSettings;
    logoImage = prepared.logoImage;
    bgImage = prepared.bgImage;
    halftoneMaskImage = prepared.halftoneMaskImage;

    self.postMessage({
      jobId,
      type: 'PROGRESS',
      percent: 35,
      stage: `Building ${resLabel} module matrix...`,
    } as ExportWorkerResponse);

    const config = buildCanvasQRConfig(normalizedSettings, {
      logoImage,
      bgImage,
      halftoneMaskImage,
      targetSize: targetSize > 0 ? targetSize : undefined,
      noStretching,
    });

    self.postMessage({
      jobId,
      type: 'PROGRESS',
      percent: 55,
      stage: `Applying geometric eye styles & layout framing...`,
    } as ExportWorkerResponse);

    const result = renderQRToCanvas(config);
    if (result.canvas.width <= 0 || result.canvas.height <= 0) {
      throw new Error(`Invalid canvas dimensions (${result.canvas.width}x${result.canvas.height})`);
    }

    if (type === 'RENDER_GIF_EXPORT') {
      const gifBytes = generateGifBytesFromBase(result.canvas, config, {
        numFrames: 20,
        onProgress: (percent, stage) => {
          self.postMessage({
            jobId,
            type: 'PROGRESS',
            percent,
            stage,
          } as ExportWorkerResponse);
        },
      });
      result.canvas.width = 0;
      result.canvas.height = 0;
      const blob = new Blob([gifBytes.buffer as ArrayBuffer], { type: 'image/gif' });
      self.postMessage({
        jobId,
        type: 'SUCCESS',
        blob,
        targetSize,
      } as ExportWorkerResponse);
      return;
    }

    self.postMessage({
      jobId,
      type: 'PROGRESS',
      percent: 85,
      stage: `Compressing background ${resLabel} PNG...`,
    } as ExportWorkerResponse);

    const blob = await canvasToBlob(result.canvas, 'image/png');
    result.canvas.width = 0;
    result.canvas.height = 0;

    self.postMessage({
      jobId,
      type: 'SUCCESS',
      blob,
      targetSize,
    } as ExportWorkerResponse);
  } catch (err: any) {
    self.postMessage({
      jobId,
      type: 'ERROR',
      error: err?.message || String(err),
    } as ExportWorkerResponse);
  } finally {
    releaseBitmaps(logoImage, bgImage, halftoneMaskImage);
  }
};
