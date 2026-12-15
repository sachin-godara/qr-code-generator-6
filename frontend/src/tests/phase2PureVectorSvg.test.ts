import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { defaultSettings, type QRSettings } from '@/types/qr';
import { DOT_STYLES, EYE_FRAME_STYLES, EYEBALL_STYLES } from '@/data/options';
import { generateQRMatrix } from '@/engines/clientQR/qrMatrix';
import {
  buildDotsSvgPath,
  buildPureVectorQrSvg,
  canBuildClientPureVectorSvg,
  emitEyeballSvg,
  emitEyeFrameSvg,
  isSvgDataUrl,
  resolveAutoAlignedEyeStyle,
  sanitizeSvgFragment,
  SvgSanitizationError,
  MAX_SVG_BYTES,
  type EyeCornerId,
} from '@/engines/clientQR/vector';
import { useQRStore } from '@/store/useQRStore';
import { useDownloadStore } from '@/store/useDownloadStore';
import { useDownloadHandlers } from '@/hooks/useDownloadHandlers';

function extractStyleId(entry: unknown): string {
  if (typeof entry === 'string') return entry;
  if (entry && typeof entry === 'object') {
    const rec = entry as Record<string, unknown>;
    if (typeof rec.id === 'string') return rec.id;
    if (typeof rec.value === 'string') return rec.value;
    if (typeof rec.key === 'string') return rec.key;
  }
  return '';
}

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

describe('Phase 2: Pure Vector <path> SVG Engine', () => {
  it('supports every frontend DOT_STYLE (all 49) with non-empty SVG <path> geometry', () => {
    const { modules } = generateQRMatrix('https://generatecustomqr.com', 'M');
    const styleIds = (DOT_STYLES as unknown[]).map(extractStyleId).filter(Boolean);
    expect(styleIds.length).toBe(49);

    for (const style of styleIds) {
      const { d } = buildDotsSvgPath(modules, style, 10, 40, 40, { skipFinders: true });
      expect(d, `dot style "${style}" should emit non-empty path d`).toBeTruthy();
      expect(d).toMatch(/^[MLHVCSQTAZmlhvcsqtaz0-9.,\s\-+eE]+$/);
    }
  });

  it('supports every frontend EYE_FRAME_STYLE (63) and EYEBALL_STYLE (52) across tl/tr/bl corners', () => {
    const frameIds = (EYE_FRAME_STYLES as unknown[]).map(extractStyleId).filter(Boolean);
    const ballIds = (EYEBALL_STYLES as unknown[]).map(extractStyleId).filter(Boolean);
    expect(frameIds.length).toBeGreaterThanOrEqual(63);
    expect(ballIds.length).toBeGreaterThanOrEqual(52);

    const corners: EyeCornerId[] = ['tl', 'tr', 'bl'];
    for (const frameStyle of frameIds) {
      for (const corner of corners) {
        for (const autoAlign of [true, false]) {
          const resolved = resolveAutoAlignedEyeStyle(frameStyle, corner, autoAlign);
          const markup = emitEyeFrameSvg(40, 40, 10, resolved, '#111827', corner);
          expect(markup, `eye frame "${frameStyle}" (${corner}) should emit <path>`).toContain('<path ');
          expect(markup).not.toContain('undefined');
          expect(markup).not.toContain('NaN');
        }
      }
    }

    for (const ballStyle of ballIds) {
      const markup = emitEyeballSvg(60, 60, 10, ballStyle, '#111827');
      expect(markup, `eyeball "${ballStyle}" should emit <path>`).toContain('<path ');
      expect(markup).not.toContain('undefined');
      expect(markup).not.toContain('NaN');
    }
  });

  it('sanitizes untrusted SVG payloads against XSS, bombs, and external paint references', () => {
    const hostileSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" onload="alert(1)">
        <defs>
          <linearGradient id="g1"><stop offset="0%" stop-color="#111"/><stop offset="100%" stop-color="#222"/></linearGradient>
        </defs>
        <script>alert("xss")</script>
        <foreignObject width="50" height="50"><div>html</div></foreignObject>
        <style>.bad { fill: red; }</style>
        <image href="https://evil.example/tracker.png" width="20" height="20"/>
        <a href="javascript:alert(2)"><rect width="10" height="10"/></a>
        <path id="p1" d="M0 0 H100 V100 H0 Z" fill="url(#g1)" onclick="alert(3)"/>
        <circle cx="50" cy="50" r="20" style="fill: url(https://evil.example/paint.svg#p); stroke: currentColor"/>
      </svg>
    `;
    const encodedUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(hostileSvg)}`;
    expect(isSvgDataUrl(encodedUrl)).toBe(true);

    const sanitized = sanitizeSvgFragment(encodedUrl, {
      prefix: 'logo_',
      currentColor: '#ff0055',
    });

    const combined = `${sanitized.defsMarkup}${sanitized.innerMarkup}`;
    expect(combined).not.toMatch(/<script/i);
    expect(combined).not.toMatch(/<foreignObject/i);
    expect(combined).not.toMatch(/<style/i);
    expect(combined).not.toMatch(/<image/i);
    expect(combined).not.toMatch(/<a[\s>]/i);
    expect(combined).not.toMatch(/on(?:load|click)/i);
    expect(combined).not.toMatch(/javascript:/i);
    expect(combined).not.toMatch(/evil\.example/i);

    expect(sanitized.defsMarkup).toContain('id="logo_g1"');
    expect(sanitized.innerMarkup).toContain('id="logo_p1"');
    expect(sanitized.innerMarkup).toContain('fill="url(#logo_g1)"');
    expect(sanitized.innerMarkup).toContain('stroke="#ff0055"');

    // Bomb checks: >20 <use> elements, nested <use>, oversized payload
    const manyUses = `<svg viewBox="0 0 10 10"><defs><rect id="r" width="1" height="1"/></defs>${'<use href="#r"/>'.repeat(21)}</svg>`;
    expect(() => sanitizeSvgFragment(manyUses)).toThrow(SvgSanitizationError);

    const nestedUse = `<svg viewBox="0 0 10 10"><defs><g id="a"><use href="#b"/></g><rect id="b" width="1" height="1"/></defs><use href="#a"/></svg>`;
    expect(() => sanitizeSvgFragment(nestedUse)).toThrow(SvgSanitizationError);

    const oversized = `<svg viewBox="0 0 10 10">${`<path d="M0 0 L1 1"/>`.repeat(Math.ceil((MAX_SVG_BYTES + 2048) / 22))}</svg>`;
    expect(() => sanitizeSvgFragment(oversized)).toThrow(SvgSanitizationError);
  }, 25000);

  it('builds pure-vector SVGs with zero <image>/<filter>, proper gradients, transparency, invert, shadows, and logos', () => {
    // 1. Gradients + shadow + rounded canvas border
    const gradSettings = makeBaseSettings({
      dots_style: 'rounded',
      eye_frame_style: 'leaf',
      eyeball_style: 'rounded',
      gradient_type: 'Diagonal (TL to BR)',
      dots_color: '#1e3a8a',
      dots_color_end: '#ec4899',
      effect_shadow: 'elevated',
      canvas_radius: 24,
      canvas_border_width: 4,
      canvas_border_color: '#0f172a',
    });
    const res1 = buildPureVectorQrSvg(gradSettings);
    expect(res1.svgMarkup).toContain('<svg ');
    expect(res1.svgMarkup).toContain('<path ');
    expect(res1.svgMarkup).toContain('gradientUnits="userSpaceOnUse"');
    expect(res1.svgMarkup).not.toContain('<image');
    expect(res1.svgMarkup).not.toContain('<filter');
    expect(res1.svgMarkup).toContain('<clipPath id="qr_canvas_');
    expect(res1.svgMarkup).toContain('fill-opacity="');

    // 2. Transparent background omits full-canvas background rect
    const transpRes = buildPureVectorQrSvg(makeBaseSettings({ bg_transparent: true }));
    expect(transpRes.svgMarkup).not.toContain(`width="${transpRes.widthVb}" height="${transpRes.heightVb}" fill=`);

    // 3. Invert colors swaps foreground & background cleanly
    const invRes = buildPureVectorQrSvg(
      makeBaseSettings({ dots_color: '#111111', bg_color: '#ffffff', invert_colors: true })
    );
    expect(invRes.svgMarkup).toContain('fill="#111111"');
    expect(invRes.svgMarkup).toContain('fill="#ffffff"');

    // 4. Preset logos + vector card finishes (must preserve root <svg> fill/stroke attrs!)
    for (const style of ['diecut', 'swiss', 'badge', 'duotone', 'editorial', 'sculpted', 'glyph'] as const) {
      const logoRes = buildPureVectorQrSvg(
        makeBaseSettings({
          preset_logo: 'Instagram',
          logo_icon_style: style,
          logo_card_shape: 'Rounded Square',
        })
      );
      expect(logoRes.svgMarkup).not.toContain('<image');
      expect(logoRes.svgMarkup).not.toContain('<filter');
      expect(logoRes.svgMarkup).toContain('<g transform=');
      if (style === 'badge' || style === 'duotone' || style === 'glyph') {
        expect(logoRes.svgMarkup).toContain('fill="none"');
        expect(logoRes.svgMarkup).toContain('stroke-width="2"');
      }
      if (style === 'badge') {
        expect(logoRes.svgMarkup).toContain('stroke="#ffffff"');
      }
    }

    // 4b. Filled-root preset logo (GitHub) preserves root fill color
    const filledPresetRes = buildPureVectorQrSvg(
      makeBaseSettings({
        preset_logo: 'GitHub',
        logo_icon_style: 'badge',
        logo_card_shape: 'Circle',
      })
    );
    expect(filledPresetRes.svgMarkup).toContain('fill="#ffffff"');

    // 5. Uploaded sanitized SVG logo (including root <svg> presentation attributes)
    const customSvgUrl = `data:image/svg+xml;base64,${btoa('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2563eb"/></svg>')}`;
    const uploadedRes = buildPureVectorQrSvg(
      makeBaseSettings({
        logo_image: customSvgUrl,
        logo_card_shape: 'Circle',
      })
    );
    expect(uploadedRes.svgMarkup).toContain('<circle cx="12" cy="12" r="10" fill="#2563eb"/>');
    expect(uploadedRes.svgMarkup).not.toContain('<image');

    const strokeCustomSvgUrl = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="9"/></svg>')}`;
    const uploadedStrokeRes = buildPureVectorQrSvg(
      makeBaseSettings({
        logo_image: strokeCustomSvgUrl,
        logo_card_shape: 'Rounded Square',
      })
    );
    expect(uploadedStrokeRes.svgMarkup).toContain('fill="none"');
    expect(uploadedStrokeRes.svgMarkup).toContain('stroke="#2563eb"');
    expect(uploadedStrokeRes.svgMarkup).toContain('stroke-width="2.5"');
  });

  it('enforces canBuildClientPureVectorSvg boundaries accurately', () => {
    expect(canBuildClientPureVectorSvg(makeBaseSettings())).toBe(true);
    expect(canBuildClientPureVectorSvg(makeBaseSettings({ frame_style: 'polaroid_frame' }))).toBe(true);
    expect(canBuildClientPureVectorSvg(makeBaseSettings({ text_style: 'floating_pill' }))).toBe(true);
    expect(canBuildClientPureVectorSvg(makeBaseSettings({ silhouette_style: 'heart_bloom' }))).toBe(true);
    expect(
      canBuildClientPureVectorSvg(
        makeBaseSettings({ halftone_mode: 'mosaic', halftone_preset: 'wifi_waves' })
      )
    ).toBe(true);
    expect(
      canBuildClientPureVectorSvg(
        makeBaseSettings({ halftone_mode: 'smooth', halftone_preset: 'wifi_waves' })
      )
    ).toBe(false);
    expect(canBuildClientPureVectorSvg(makeBaseSettings({ effect_risograph: true }))).toBe(false);
    expect(canBuildClientPureVectorSvg(makeBaseSettings({ bg_image: 'data:image/png;base64,AAAA' }))).toBe(false);
    expect(canBuildClientPureVectorSvg(makeBaseSettings({ logo_image: 'data:image/png;base64,AAAA' }))).toBe(false);
    expect(
      canBuildClientPureVectorSvg(
        makeBaseSettings({ logo_image: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"/>' })
      )
    ).toBe(true);
  });

  describe('useDownloadHandlers integration for Pure-Vector SVG (single & batch)', () => {
    let origFetch: typeof globalThis.fetch;
    let origCreateObjectURL: typeof URL.createObjectURL;
    let origRevokeObjectURL: typeof URL.revokeObjectURL;
    let createdBlobs: Blob[] = [];
    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      createdBlobs = [];
      origFetch = globalThis.fetch;
      origCreateObjectURL = URL.createObjectURL;
      origRevokeObjectURL = URL.revokeObjectURL;

      fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        blob: async () => new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type: 'image/svg+xml' }),
        text: async () => '',
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      URL.createObjectURL = vi.fn((blob: Blob) => {
        createdBlobs.push(blob);
        return `blob:test-${createdBlobs.length}`;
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
        downloadFormat: 'SVG',
        downloadSize: 1024,
        batchFormat: 'SVG',
        batchSize: '1024',
        noStretching: true,
        customFilename: 'test-pure-svg',
        isDownloading: false,
        isBatchGenerating: false,
      });
    });

    afterEach(() => {
      globalThis.fetch = origFetch;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
      vi.restoreAllMocks();
    });

    it('exports single unframed pure-vector SVG 100% locally with zero fetch() calls', async () => {
      const { result } = renderHook(() => useDownloadHandlers());
      expect(result.current.vectorEligible).toBe(true);
      expect(result.current.clientPureSvgEligible).toBe(true);

      await act(async () => {
        await result.current.handleDownloadCustom();
      });

      expect(fetchMock).not.toHaveBeenCalled();
      expect(createdBlobs.length).toBe(1);
      expect(createdBlobs[0].type).toContain('image/svg+xml');
      const svgText = await createdBlobs[0].text();
      expect(svgText).toContain('<svg ');
      expect(svgText).toContain('<path ');
      expect(svgText).not.toContain('<image');
    });

    it('exports batch unframed pure-vector SVG ZIP 100% locally with zero fetch() calls', async () => {
      useQRStore.getState().setBatchData(
        [
          { url: 'https://example.com/a', name: 'Alpha' },
          { url: 'https://example.com/b', name: 'Beta' },
          { url: 'https://example.com/c', name: 'Gamma' },
        ],
        ['url', 'name'],
        'url',
        'name'
      );

      const { result } = renderHook(() => useDownloadHandlers());
      await act(async () => {
        await result.current.handleBatchDownload();
      });

      expect(fetchMock).not.toHaveBeenCalled();
      expect(createdBlobs.length).toBe(1);
      const zipBuf = await createdBlobs[0].arrayBuffer();
      const zipStr = new TextDecoder('latin1').decode(zipBuf);
      expect(zipStr).toContain('Alpha.svg');
      expect(zipStr).toContain('Beta.svg');
      expect(zipStr).toContain('Gamma.svg');
      expect(zipStr).toContain('<path ');
    });

    it('exports framed pure-vector SVGs 100% locally in Phase 3 with zero fetch() calls', async () => {
      useQRStore.getState().updateSettings({ frame_style: 'polaroid_frame' });
      const { result } = renderHook(() => useDownloadHandlers());

      expect(result.current.vectorEligible).toBe(true);
      expect(result.current.clientPureSvgEligible).toBe(true);

      await act(async () => {
        await result.current.handleDownloadCustom();
      });

      expect(fetchMock).not.toHaveBeenCalled();
      expect(createdBlobs.length).toBe(1);
      const svgText = await createdBlobs[0].text();
      expect(svgText).toContain('<svg ');
      expect(svgText).toContain('<path ');
      expect(svgText).not.toContain('<image');
    });
  });
});
