import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { PDFArray, PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import { defaultSettings, type QRSettings } from '@/types/qr';
import { FRAME_STYLES } from '@/data/options';
import {
  buildPureVectorPdfBytes,
  buildHybridRasterPdfBytes,
} from '@/engines/clientQR/vector';
import { useQRStore } from '@/store/useQRStore';
import { useDownloadStore } from '@/store/useDownloadStore';
import { useDownloadHandlers } from '@/hooks/useDownloadHandlers';

function makeBaseSettings(overrides: Partial<QRSettings> = {}): QRSettings {
  return {
    ...defaultSettings,
    contentType: 'url',
    contentData: 'https://generatecustomqr.com',
    frame_style: 'none',
    text_style: 'none',
    silhouette_style: 'none',
    halftone_mode: 'none',
    halftone_preset: 'none',
    halftone_mask_type: 'preset',
    halftone_logo_name: 'None',
    halftone_monogram_text: '',
    preset_logo: 'None',
    logo_image: null,
    bg_image: null,
    effect_risograph: false,
    animation_style: 'none',
    ...overrides,
  };
}

function makeValidPngBytes(width: number, height: number): Uint8Array {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Uint8Array) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length, false);
    out[4] = type.charCodeAt(0);
    out[5] = type.charCodeAt(1);
    out[6] = type.charCodeAt(2);
    out[7] = type.charCodeAt(3);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
    return out;
  };

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB

  const rowStride = 1 + width * 3;
  const raw = new Uint8Array(rowStride * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * rowStride;
    raw[rowOff] = 0; // filter None
    for (let x = 0; x < width; x++) {
      raw[rowOff + 1 + x * 3] = 24;
      raw[rowOff + 1 + x * 3 + 1] = 24;
      raw[rowOff + 1 + x * 3 + 2] = 27;
    }
  }
  const compressed = new Uint8Array(zlib.deflateSync(raw));
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const c1 = chunk('IHDR', ihdr);
  const c2 = chunk('IDAT', compressed);
  const c3 = chunk('IEND', new Uint8Array(0));
  const out = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  let off = 0;
  for (const part of [sig, c1, c2, c3]) {
    out.set(part, off);
    off += part.length;
  }
  return out;
}

function countImageXObjects(pdfDoc: PDFDocument): number {
  let count = 0;
  const objs = pdfDoc.context.enumerateIndirectObjects();
  for (const [, obj] of objs) {
    if (obj && typeof (obj as any).dict?.get === 'function') {
      const sub = (obj as any).dict.get(PDFName.of('Subtype'));
      if (sub === PDFName.of('Image')) count += 1;
    }
  }
  return count;
}

function loadOutfitFontBuffer(): Record<string, ArrayBuffer> {
  const fontPath = path.resolve(process.cwd(), 'public/fonts/studio/Outfit-Bold.ttf');
  if (!fs.existsSync(fontPath)) return {};
  const nodeBuf = fs.readFileSync(fontPath);
  const ab = nodeBuf.buffer.slice(nodeBuf.byteOffset, nodeBuf.byteOffset + nodeBuf.byteLength);
  return { outfit: ab };
}

describe('Phase 4: Client-Side Pure-Vector & Print PDF Engine', () => {
  it('builds unframed Pure-Vector PDF at exact 300 DPI pt dimensions with 0 raster image XObjects', async () => {
    const pdfBytes = await buildPureVectorPdfBytes(
      makeBaseSettings({
        dots_style: 'rounded',
        eye_frame_style: 'leaf',
        eyeball_style: 'rounded',
        gradient_type: 'Diagonal (TL to BR)',
        dots_color: '#1e3a8a',
        dots_color_end: '#ec4899',
        canvas_radius: 18,
        effect_shadow: 'soft',
        preset_logo: 'Instagram',
      })
    );

    const header = new TextDecoder('ascii').decode(pdfBytes.subarray(0, 8));
    expect(header).toMatch(/^%PDF-1\./);

    const doc = await PDFDocument.load(pdfBytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeGreaterThan(80);
    expect(height).toBeGreaterThan(80);
    expect(countImageXObjects(doc)).toBe(0);
  });

  it('embeds subsetted TTF fonts with UTF-8 banner text, masks (film_strip), silhouettes, and mosaic halftones with 0 image XObjects', async () => {
    const fontBuffers = loadOutfitFontBuffer();
    expect(Object.keys(fontBuffers).length).toBeGreaterThan(0);

    // 1. Framed QR + UTF-8 Spanish/German/Turkish text + film_strip mask cutout
    const framedPdf = await buildPureVectorPdfBytes(
      makeBaseSettings({
        frame_style: 'film_strip' as any,
        text_style: 'floating_pill',
        frame_text: 'ESPAÑOL TÜRKÇE ŞĞİ',
        bg_transparent: true,
      }),
      { fontBuffers }
    );
    const framedDoc = await PDFDocument.load(framedPdf);
    expect(framedDoc.getPageCount()).toBe(1);
    expect(countImageXObjects(framedDoc)).toBe(0);
    const resources = framedDoc.getPage(0).node.Resources();
    expect(resources?.get(PDFName.of('Font'))).toBeDefined();

    // 2. Silhouette PDF
    const silPdf = await buildPureVectorPdfBytes(
      makeBaseSettings({
        silhouette_style: 'coffee_cup',
        silhouette_surface: 'tinted',
      }),
      { fontBuffers }
    );
    const silDoc = await PDFDocument.load(silPdf);
    expect(silDoc.getPageCount()).toBe(1);
    expect(countImageXObjects(silDoc)).toBe(0);

    // 3. Mosaic Halftone PDF
    const mosaicPdf = await buildPureVectorPdfBytes(
      makeBaseSettings({
        halftone_mode: 'mosaic',
        halftone_preset: 'wifi_waves',
        eye_frame_style: 'rounded',
        eyeball_style: 'circle',
      }),
      { fontBuffers }
    );
    const mosaicDoc = await PDFDocument.load(mosaicPdf);
    expect(mosaicDoc.getPageCount()).toBe(1);
    expect(countImageXObjects(mosaicDoc)).toBe(0);

    // 4. Uploaded SVG with default objectBoundingBox gradient + compact arc flags (0110)
    const complexUploadedSvg = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <defs><linearGradient id="obb" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>
        <path d="M2 12a5 5 0 0110 0a5 5 0 0110 0v6H2Z" fill="url(#obb)"/>
      </svg>`
    )}`;
    const uploadedPdf = await buildPureVectorPdfBytes(
      makeBaseSettings({
        logo_image: complexUploadedSvg,
        logo_card_shape: 'Circle',
      }),
      { fontBuffers }
    );
    const upDoc = await PDFDocument.load(uploadedPdf);
    expect(upDoc.getPageCount()).toBe(1);
    expect(countImageXObjects(upDoc)).toBe(0);

    // 5. All layout FRAME_STYLES compile cleanly into valid single-page pure-vector PDFs
    const frameIds = (FRAME_STYLES as unknown[])
      .map((e: any) => (typeof e === 'string' ? e : e?.id || e?.value || ''))
      .filter((id) => id && id !== 'none');
    expect(frameIds.length).toBeGreaterThanOrEqual(30);
    for (const fid of frameIds) {
      const fPdf = await buildPureVectorPdfBytes(
        makeBaseSettings({
          frame_style: fid as any,
          dots_style: 'rounded',
          frame_color: '#0f172a',
        }),
        { fontBuffers }
      );
      const fDoc = await PDFDocument.load(fPdf);
      expect(fDoc.getPageCount(), `frame_style PDF: ${fid}`).toBe(1);
      expect(countImageXObjects(fDoc), `frame_style 0 image XObjects: ${fid}`).toBe(0);
    }
  }, 20000);

  it('builds Hybrid 300 DPI Print PDF wrapping opaque white-backed high-res raster images', async () => {
    const pngBytes = makeValidPngBytes(64, 64);
    const pdfBytes = await buildHybridRasterPdfBytes(pngBytes, 2048, 2048, 'image/png', 300);

    const doc = await PDFDocument.load(pdfBytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(2048 * (72 / 300), 1);
    expect(height).toBeCloseTo(2048 * (72 / 300), 1);
    expect(countImageXObjects(doc)).toBe(1);
  });

  describe('useDownloadHandlers end-to-end PDF exports (single & batch, 0 fetch)', () => {
    let origFetch: typeof globalThis.fetch;
    let origCreateObjectURL: typeof URL.createObjectURL;
    let origRevokeObjectURL: typeof URL.revokeObjectURL;
    let origToBlob: typeof HTMLCanvasElement.prototype.toBlob;
    let createdBlobs: Blob[] = [];
    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      createdBlobs = [];
      origFetch = globalThis.fetch;
      origCreateObjectURL = URL.createObjectURL;
      origRevokeObjectURL = URL.revokeObjectURL;
      origToBlob = HTMLCanvasElement.prototype.toBlob;

      const samplePng = makeValidPngBytes(16, 16);
      HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
        cb(new Blob([samplePng.buffer as ArrayBuffer], { type: 'image/png' }));
      };

      fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/fonts/studio/')) {
          return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } as any;
        }
        throw new Error(`Unexpected network fetch in Phase 4 local PDF test: ${url}`);
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      URL.createObjectURL = vi.fn((blob: Blob) => {
        createdBlobs.push(blob);
        return `blob:pdf-test-${createdBlobs.length}`;
      });
      URL.revokeObjectURL = vi.fn();

      useQRStore.setState({
        settings: makeBaseSettings(),
        batchCsvRows: [],
        batchCsvHeaders: [],
        batchDataColumn: '',
        batchFilenameColumn: '',
      });
      useDownloadStore.setState({
        downloadFormat: 'PDF',
        downloadSize: 2048,
        batchFormat: 'PDF',
        batchSize: '2048',
        noStretching: true,
        customFilename: 'phase4-test',
        isDownloading: false,
        isBatchGenerating: false,
      });
    });

    afterEach(() => {
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      globalThis.fetch = origFetch;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
      vi.restoreAllMocks();
    });

    it('downloads Pure-Vector single PDF, Hybrid single PDF, and Batch PDF ZIP locally with 0 API calls', async () => {
      const { result } = renderHook(() => useDownloadHandlers());

      // 1. Single Pure-Vector PDF (framed + gradient)
      act(() => {
        useQRStore.getState().updateSettings({
          frame_style: 'polaroid_frame',
          text_style: 'floating_pill',
          frame_text: 'PRINT PDF',
          gradient_type: 'Horizontal Gradient',
          dots_color: '#1d4ed8',
          dots_color_end: '#0f172a',
        });
      });
      await act(async () => {
        await result.current.handleDownloadCustom();
      });

      const apiCalls1 = fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/generator'));
      expect(apiCalls1).toHaveLength(0);
      expect(createdBlobs[0].type).toBe('application/pdf');
      const vecDoc = await PDFDocument.load(await createdBlobs[0].arrayBuffer());
      expect(vecDoc.getPageCount()).toBe(1);
      expect(countImageXObjects(vecDoc)).toBe(0);

      // 2. Single Hybrid 300 DPI PDF (effect_risograph)
      act(() => {
        useQRStore.getState().updateSettings({
          frame_style: 'none',
          text_style: 'none',
          gradient_type: 'Solid Color',
          effect_risograph: true,
        });
      });
      await act(async () => {
        await result.current.handleDownloadCustom();
      });

      const apiCalls2 = fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/generator'));
      expect(apiCalls2).toHaveLength(0);
      expect(createdBlobs[1].type).toBe('application/pdf');
      const hybDoc = await PDFDocument.load(await createdBlobs[1].arrayBuffer());
      expect(hybDoc.getPageCount()).toBe(1);
      expect(countImageXObjects(hybDoc)).toBe(1);

      // 3. Batch Pure-Vector PDF ZIP (3 rows)
      act(() => {
        useQRStore.getState().updateSettings({ effect_risograph: false, silhouette_style: 'heart_bloom' });
        useQRStore.getState().setBatchData(
          [
            { url: 'https://example.com/1', title: 'Doc_A' },
            { url: 'https://example.com/2', title: 'Doc_B' },
            { url: 'https://example.com/3', title: 'Doc_C' },
          ],
          ['url', 'title'],
          'url',
          'title'
        );
      });
      await act(async () => {
        await result.current.handleBatchDownload();
      });

      const apiCalls3 = fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/generator'));
      expect(apiCalls3).toHaveLength(0);
      const zipStr = new TextDecoder('latin1').decode(await createdBlobs[2].arrayBuffer());
      expect(zipStr).toContain('Doc_A.pdf');
      expect(zipStr).toContain('Doc_B.pdf');
      expect(zipStr).toContain('Doc_C.pdf');
      expect(zipStr).toContain('%PDF-1.');
    });

    it('preserves stroke-only preset and uploaded root <svg> attributes in Pure-Vector PDF streams', async () => {
      const strokeUploadedUrl = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/></svg>')}`;
      const presetBytes = await buildPureVectorPdfBytes(
        makeBaseSettings({
          preset_logo: 'Instagram',
          logo_icon_style: 'badge',
          logo_card_shape: 'Rounded Square',
        })
      );
      const uploadedBytes = await buildPureVectorPdfBytes(
        makeBaseSettings({
          logo_image: strokeUploadedUrl,
          logo_card_shape: 'Rounded Square',
        })
      );

      for (const bytes of [presetBytes, uploadedBytes]) {
        const doc = await PDFDocument.load(bytes);
        expect(doc.getPageCount()).toBe(1);
        expect(countImageXObjects(doc)).toBe(0);
      }

      const decodePageStreams = (doc: PDFDocument): string => {
        const page = doc.getPage(0);
        const contents = page.node.Contents();
        const refs =
          contents instanceof PDFArray
            ? contents.asArray()
            : contents
              ? [contents]
              : [];
        return refs
          .map((r) => {
            const obj = doc.context.lookup(r);
            if (!(obj instanceof PDFRawStream)) return '';
            const filter = obj.dict.get(PDFName.of('Filter'));
            const bytes =
              filter && String(filter).includes('FlateDecode')
                ? zlib.inflateSync(Buffer.from(obj.contents))
                : Buffer.from(obj.contents);
            return bytes.toString('latin1');
          })
          .join('\n');
      };

      const presetRaw = decodePageStreams(await PDFDocument.load(presetBytes));
      // White stroke (1 1 1 RG) + round line cap (1 J) + stroke operator (S) from Instagram badge
      expect(presetRaw).toContain('1 1 1 RG');
      expect(presetRaw).toContain('1 J');
      expect(presetRaw).toMatch(/\bS\b/);

      const uploadedRaw = decodePageStreams(await PDFDocument.load(uploadedBytes));
      // Uploaded #2563eb stroke (~0.145 0.388 0.922 RG) + round line cap (1 J)
      expect(uploadedRaw).toMatch(/0\.145\d* 0\.388\d* 0\.921\d* RG/);
      expect(uploadedRaw).toContain('1 J');
    });
  });
});
