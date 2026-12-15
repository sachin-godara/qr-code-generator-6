import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { FONT_STYLES } from '@/data/options';
import { resolveStudioFontSpec, STUDIO_FONT_CSS_URL } from '@/data/studioFontManifest';
import { stripLogoBackgroundPixels } from '@/engines/clientQR/logoProcessor';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import {
  extractPngDimensions,
  uint8ArrayToBase64,
  wrapPngBytesInHybridSvg,
  blobToUint8Array,
} from '@/utils/pngDimensions';
import {
  exportHybridSVG,
  exportBatchPNGBuffers,
  exportBatchHybridSVGBuffers,
  stripAnimationForStaticExport,
} from '@/services/qrExportService';
import { useDownloadHandlers } from '@/hooks/useDownloadHandlers';
import { useQRStore } from '@/store/useQRStore';
import { useDownloadStore } from '@/store/useDownloadStore';
import { defaultSettings as DEFAULT_QR_SETTINGS } from '@/types/qr';

function buildMinimalPngBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13, false);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  bytes[24] = 8; // bit depth
  bytes[25] = 6; // RGBA
  return bytes;
}

describe('Phase 1: Self-hosted Studio Fonts', () => {
  it('resolves every FONT_STYLES entry to an existing self-hosted TTF and CSS file', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const cssPath = path.join(publicDir, STUDIO_FONT_CSS_URL.replace(/^\//, ''));
    expect(fs.existsSync(cssPath)).toBe(true);
    const cssContent = fs.readFileSync(cssPath, 'utf-8');

    for (const label of FONT_STYLES) {
      const spec = resolveStudioFontSpec(label);
      const ttfPath = path.join(publicDir, spec.path.replace(/^\//, ''));
      expect(fs.existsSync(ttfPath)).toBe(true);
      expect(cssContent).toContain(spec.path);
      expect(cssContent).toContain(`font-family: "${spec.family}"`);
    }
  });
});

describe('Phase 1: Client-side Logo Background Removal', () => {
  it('strips matching target background pixels within tolerance and preserves foreground pixels', () => {
    // 2x2 RGBA: pure white, near-white (within tol 30), red logo pixel, already transparent
    const pixels = new Uint8ClampedArray([
      255, 255, 255, 255,
      242, 244, 240, 255,
      220, 20, 30, 255,
      255, 255, 255, 0,
    ]);

    stripLogoBackgroundPixels(pixels, '#ffffff', 30);

    expect(pixels[3]).toBe(0);   // exact white -> stripped
    expect(pixels[7]).toBe(0);   // distance ~24.8 <= 30 -> stripped
    expect(pixels[11]).toBe(255); // red foreground -> preserved
    expect(pixels[15]).toBe(0);  // already transparent -> stays 0
  });

  it('activates removeLogoBg in buildCanvasQRConfig only when uploaded logo_image exists', () => {
    const withUpload = buildCanvasQRConfig({
      ...DEFAULT_QR_SETTINGS,
      remove_logo_bg: true,
      logo_bg_color: '#ffffff',
      logo_bg_tolerance: 45,
      logo_image: 'data:image/png;base64,abc',
    });
    expect(withUpload.removeLogoBg).toBe(true);
    expect(withUpload.logoBgTolerance).toBe(45);

    const withoutUpload = buildCanvasQRConfig({
      ...DEFAULT_QR_SETTINGS,
      remove_logo_bg: true,
      preset_logo: 'WiFi',
      logo_image: null,
    });
    expect(withoutUpload.removeLogoBg).toBe(false);
  });
});

describe('Phase 1: PNG IHDR & Client Hybrid SVG', () => {
  it('extracts exact square and asymmetric PNG dimensions and wraps in Hybrid SVG', async () => {
    const pngBytes = buildMinimalPngBytes(1640, 2048);
    expect(extractPngDimensions(pngBytes)).toEqual({ width: 1640, height: 2048 });

    const svgBlob = wrapPngBytesInHybridSvg(pngBytes);
    expect(svgBlob.type).toContain('image/svg+xml');
    const svgText = new TextDecoder().decode(await blobToUint8Array(svgBlob));

    expect(svgText).toContain('viewBox="0 0 1640 2048"');
    expect(svgText).toContain(`href="data:image/png;base64,${uint8ArrayToBase64(pngBytes)}"`);
    expect(svgText).toContain('width="1640" height="2048"');
  });

  it('exportHybridSVG produces SVG locally (>=2048px) with zero network fetch calls', async () => {
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    const validPng = buildMinimalPngBytes(2048, 2048);
    HTMLCanvasElement.prototype.toBlob = function (cb: any) {
      cb?.(new Blob([validPng as any], { type: 'image/png' }));
    };

    const origFetch = globalThis.fetch;
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as any;

    try {
      const svgBlob = await exportHybridSVG(
        {
          ...DEFAULT_QR_SETTINGS,
          effect_risograph: true,
          animation_style: 'liquid_shimmer',
        },
        { targetSize: 1024 }
      );
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(svgBlob.type).toContain('image/svg+xml');
      const svgText = new TextDecoder().decode(await blobToUint8Array(svgBlob));
      expect(svgText).toContain('viewBox="0 0 2048 2048"');
    } finally {
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      globalThis.fetch = origFetch;
    }
  });

  it('stripAnimationForStaticExport clears animation_style cleanly', () => {
    const stripped = stripAnimationForStaticExport({
      ...DEFAULT_QR_SETTINGS,
      animation_style: 'cyber_glitch',
    });
    expect(stripped.animation_style).toBe('none');
  });
});

describe('Phase 1: Client-Only Complex Batch PNG & Hybrid SVG Handlers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useQRStore.getState().resetSettings();
    useDownloadStore.getState().setDownloadFormat('PNG');
    useDownloadStore.getState().setDownloadSize(1024);
    useDownloadStore.getState().setBatchFormat('PNG');
    useDownloadStore.getState().setBatchSize('1024');
  });

  it('exportBatchPNGBuffers and exportBatchHybridSVGBuffers run locally with zero fetch calls', async () => {
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    const validPng = buildMinimalPngBytes(2048, 2048);
    HTMLCanvasElement.prototype.toBlob = function (cb: any) {
      cb?.(new Blob([validPng as any], { type: 'image/png' }));
    };
    const origFetch = globalThis.fetch;
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as any;

    try {
      const items = [
        { data: 'https://example.com/1', filename: 'Item_One' },
        { data: 'https://example.com/2', filename: 'Item_Two' },
      ];

      const pngEntries = await exportBatchPNGBuffers(
        { ...DEFAULT_QR_SETTINGS, effect_risograph: true, halftone_mode: 'smooth', halftone_preset: 'wifi_waves' },
        items,
        { targetSize: 1024 }
      );
      expect(pngEntries.map((e) => e.filename)).toEqual(['Item_One.png', 'Item_Two.png']);

      const svgEntries = await exportBatchHybridSVGBuffers(
        { ...DEFAULT_QR_SETTINGS, effect_risograph: true },
        items,
        { targetSize: 1024 }
      );
      expect(svgEntries.map((e) => e.filename)).toEqual(['Item_One.svg', 'Item_Two.svg']);
      const firstSvg = new TextDecoder().decode(svgEntries[0].data);
      expect(firstSvg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      globalThis.fetch = origFetch;
    }
  });

  it('useDownloadHandlers processes complex-styled PNG batches and Hybrid SVG downloads without server calls', async () => {
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    const validPng = buildMinimalPngBytes(2048, 2048);
    HTMLCanvasElement.prototype.toBlob = function (cb: any) {
      cb?.(new Blob([validPng as any], { type: 'image/png' }));
    };

    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreate(tag);
      if (tag === 'a') el.click = vi.fn();
      return el;
    });
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-local');
    URL.revokeObjectURL = vi.fn();

    const origFetch = globalThis.fetch;
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    });
    globalThis.fetch = fetchSpy as any;

    try {
      // 1. Complex-styled Batch PNG -> 0 fetch calls
      useQRStore.getState().updateSettings({
        contentType: 'batch',
        effect_risograph: true,
        halftone_mode: 'smooth',
        halftone_preset: 'wifi_waves',
      });
      useQRStore.getState().setBatchData(
        [
          { Data: 'https://a.test', Name: 'Alpha' },
          { Data: 'https://b.test', Name: 'Beta' },
        ],
        ['Data', 'Name'],
        'Data',
        'Name'
      );
      useDownloadStore.getState().setBatchFormat('PNG');

      const { result } = renderHook(() => useDownloadHandlers());
      await act(async () => {
        await result.current.handleBatchDownload();
      });
      expect(fetchSpy).not.toHaveBeenCalled();

      // 1b. Hybrid SVG Batch (!vectorEligible) -> 0 fetch calls
      useDownloadStore.getState().setBatchFormat('SVG');
      await act(async () => {
        await result.current.handleBatchDownload();
      });
      expect(fetchSpy).not.toHaveBeenCalled();

      // 2. Hybrid SVG single download (!vectorEligible) -> 0 fetch calls
      useDownloadStore.getState().setDownloadFormat('SVG');
      await act(async () => {
        await result.current.handleDownloadCustom();
      });
      expect(fetchSpy).not.toHaveBeenCalled();

      // 3. Framed SVG single download (vectorEligible & clientPureSvgEligible in Phase 3) -> 0 fetch calls
      act(() => {
        useQRStore.getState().updateSettings({
          effect_risograph: false,
          halftone_mode: 'none',
          halftone_preset: 'none',
          frame_style: 'polaroid_frame',
        });
      });
      await act(async () => {
        await result.current.handleDownloadCustom();
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
      globalThis.fetch = origFetch;
    }
  });
});
