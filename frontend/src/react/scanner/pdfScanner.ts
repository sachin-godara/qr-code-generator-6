import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export interface PdfRenderOptions {
  maxPages?: number;
  renderScale?: number;
  maxEdgePx?: number;
}

/**
 * Renders up to `maxPages` pages of a PDF locally inside the browser using a
 * self-hosted pdfjs-dist worker (`worker-src 'self'`), avoiding server uploads
 * for standard multi-page PDF QR scanning.
 */
export async function renderPdfPagesToImageFiles(
  file: File,
  options: PdfRenderOptions = {}
): Promise<File[]> {
  const maxPages = Math.max(1, options.maxPages ?? 5);
  const renderScale = options.renderScale ?? 2.5;
  const maxEdgePx = options.maxEdgePx ?? 2800;

  if (pdfjsLib.GlobalWorkerOptions.workerSrc !== pdfWorkerUrl) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  }

  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdfDoc = await loadingTask.promise;

  const baseName = file.name.replace(/\.pdf$/i, '') || 'document';
  const renderedFiles: File[] = [];

  try {
    const pageLimit = Math.min(pdfDoc.numPages, maxPages);
    for (let pageNumber = 1; pageNumber <= pageLimit; pageNumber++) {
      const page = await pdfDoc.getPage(pageNumber);
      const canvas = document.createElement('canvas');

      try {
        const baseViewport = page.getViewport({ scale: 1 });
        const maxBaseEdge = Math.max(baseViewport.width, baseViewport.height, 1);
        const clampedScale = Math.min(renderScale, maxEdgePx / maxBaseEdge);
        const viewport = page.getViewport({ scale: Math.max(0.5, clampedScale) });

        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));

        await page.render({
          canvas,
          viewport,
          background: '#ffffff',
        }).promise;

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((result) => resolve(result), 'image/png')
        );
        if (blob) {
          renderedFiles.push(
            new File([blob], `${baseName}-page-${pageNumber}.png`, {
              type: 'image/png',
            })
          );
        }
      } finally {
        page.cleanup();
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  } finally {
    await pdfDoc.destroy();
  }

  return renderedFiles;
}

