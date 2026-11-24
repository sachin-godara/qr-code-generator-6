import type { QRSettings } from '@/types/qr';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { buildCanvasQRConfig } from '@/engines/clientQR';

export interface ExportWorkerRequest {
  type: 'RENDER_EXPORT';
  settings: QRSettings;
  targetSize: number;
  logoDataUrl?: string | null;
}

export type ExportWorkerResponse =
  | { type: 'PROGRESS'; percent: number; stage: string }
  | { type: 'SUCCESS'; blob: Blob; targetSize: number }
  | { type: 'ERROR'; error: string };

self.onmessage = async (e: MessageEvent<ExportWorkerRequest>) => {
  const { type, settings, targetSize, logoDataUrl } = e.data;
  if (type !== 'RENDER_EXPORT') return;

  try {
    self.postMessage({
      type: 'PROGRESS',
      percent: 15,
      stage: `Initializing ${targetSize}px vector canvas...`,
    } as ExportWorkerResponse);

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

    self.postMessage({
      type: 'PROGRESS',
      percent: 30,
      stage: `Building ${targetSize}px module matrix...`,
    } as ExportWorkerResponse);

    // 2. Build 100% unified CanvasQRConfig matching preview exactly
    const config = buildCanvasQRConfig(settings, {
      logoImage,
      targetSize,
    });

    self.postMessage({
      type: 'PROGRESS',
      percent: 55,
      stage: `Applying geometric eye styles & layout framing...`,
    } as ExportWorkerResponse);

    // 3. Render directly onto OffscreenCanvas
    const result = renderQRToCanvas(config);

    self.postMessage({
      type: 'PROGRESS',
      percent: 85,
      stage: `Compressing background ${targetSize}px PNG...`,
    } as ExportWorkerResponse);

    // 4. Convert OffscreenCanvas to PNG Blob in background
    const blob = await canvasToBlob(result.canvas, 'image/png');

    self.postMessage({
      type: 'SUCCESS',
      blob,
      targetSize,
    } as ExportWorkerResponse);
  } catch (err: any) {
    self.postMessage({
      type: 'ERROR',
      error: err?.message || String(err),
    } as ExportWorkerResponse);
  }
};

