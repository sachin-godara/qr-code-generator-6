import type { QRSettings } from '@/types/qr';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { generateGifBytesFromBase } from '@/engines/clientQR/animationEngine';

export interface ExportWorkerRequest {
  jobId: string;
  type: 'RENDER_EXPORT' | 'RENDER_GIF_EXPORT';
  settings: QRSettings;
  targetSize: number;
  noStretching?: boolean;
  logoDataUrl?: string | null;
  halftoneMaskDataUrl?: string | null;
}

export type ExportWorkerResponse =
  | { jobId: string; type: 'PROGRESS'; percent: number; stage: string }
  | { jobId: string; type: 'SUCCESS'; blob: Blob; targetSize: number }
  | { jobId: string; type: 'ERROR'; error: string };

async function ensureWorkerFontLoaded(fontName: string): Promise<void> {
  if (typeof FontFace === 'undefined' || !(self as any).fonts) return;
  const cleanName = fontName.replace(/\s*\(.*?\)/, '').trim();
  if (!cleanName) return;

  try {
    if ((self as any).fonts.check?.(`bold 16px "${cleanName}"`)) {
      return;
    }
    const fontUrlParam = cleanName.replace(/\s+/g, '+');
    const cssUrl = `https://fonts.googleapis.com/css2?family=${fontUrlParam}:wght@400;700&display=swap`;
    const res = await fetch(cssUrl);
    if (!res.ok) return;
    const cssText = await res.text();
    const fontRegex = new RegExp("src:\\s*url\\((['\"]?(https://[^)'\"]+)['\"]?\\)", "g");
    let match: RegExpExecArray | null;
    while ((match = fontRegex.exec(cssText)) !== null) {
      const fontUrl = match[2];
      try {
        const fontFace = new FontFace(cleanName, `url(${fontUrl})`, { weight: 'bold' });
        await fontFace.load();
        (self as any).fonts.add(fontFace);
      } catch { }
    }
    await (self as any).fonts.ready;
  } catch (err) {
    console.warn('[qrExportWorker] Could not load font:', cleanName, err);
  }
}

self.onmessage = async (e: MessageEvent<ExportWorkerRequest>) => {
  const { jobId, type, settings, targetSize, noStretching, logoDataUrl, halftoneMaskDataUrl } = e.data;
  if (type !== 'RENDER_EXPORT' && type !== 'RENDER_GIF_EXPORT') return;

  try {
    const resLabel = targetSize > 0 ? `${targetSize}px` : 'native';
    self.postMessage({
      jobId,
      type: 'PROGRESS',
      percent: 15,
      stage: `Initializing ${resLabel} vector canvas...`,
    } as ExportWorkerResponse);

    // Normalize font key mismatch (settings.font_name vs settings.frame_font)
    const effectiveFont = settings.font_name || (settings as any).frame_font || 'Outfit (Modern)';
    settings.font_name = effectiveFont;
    (settings as any).frame_font = effectiveFont;

    // Load custom font in Worker if text banner is active
    if (settings.text_style && settings.text_style !== 'none') {
      self.postMessage({
        jobId,
        type: 'PROGRESS',
        percent: 20,
        stage: `Loading frame typography (${effectiveFont})...`,
      } as ExportWorkerResponse);
      await ensureWorkerFontLoaded(effectiveFont);
    }

    // Load monogram font in Worker if Halftone Monogram mask is active
    if (settings.halftone_mask_type === 'monogram' && settings.halftone_monogram_text?.trim()) {
      const monoFont = settings.halftone_monogram_font || effectiveFont;
      await ensureWorkerFontLoaded(monoFont);
    }

    // 1. Decode logo bitmap if present
    let logoImage: ImageBitmap | null = null;
    if (logoDataUrl) {
      try {
        const resp = await fetch(logoDataUrl);
        const blob = await resp.blob();
        logoImage = await createImageBitmap(blob);
      } catch (err) {
        console.warn('[qrExportWorker] Could not decode logo bitmap, proceeding without logo:', err);
      }
    }

    // 2. Decode background image bitmap if present
    let bgImage: ImageBitmap | null = null;
    if (settings.bg_image) {
      try {
        const resp = await fetch(settings.bg_image);
        const blob = await resp.blob();
        bgImage = await createImageBitmap(blob);
      } catch (err) {
        console.warn('[qrExportWorker] Could not decode bg_image bitmap, proceeding without bg image:', err);
      }
    }

    // 2b. Decode halftone logo mask bitmap if present
    let halftoneMaskImage: ImageBitmap | null = null;
    if (halftoneMaskDataUrl) {
      try {
        const resp = await fetch(halftoneMaskDataUrl);
        const blob = await resp.blob();
        halftoneMaskImage = await createImageBitmap(blob);
      } catch (err) {
        console.warn('[qrExportWorker] Could not decode halftone logo mask bitmap:', err);
      }
    }

    const resLabelMatrix = targetSize > 0 ? `${targetSize}px` : 'native';
    self.postMessage({
      jobId,
      type: 'PROGRESS',
      percent: 35,
      stage: `Building ${resLabelMatrix} module matrix...`,
    } as ExportWorkerResponse);

    // 3. Build 100% unified CanvasQRConfig matching preview exactly
    const config = buildCanvasQRConfig(settings, {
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

    // 3. Render base high-res QR directly onto OffscreenCanvas
    const result = renderQRToCanvas(config);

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
      stage: `Compressing background ${targetSize}px PNG...`,
    } as ExportWorkerResponse);

    // 4. Convert OffscreenCanvas to PNG Blob in background
    const blob = await canvasToBlob(result.canvas, 'image/png');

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
  }
};
