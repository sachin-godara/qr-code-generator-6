import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { defaultSettings, type QRSettings, type SilhouetteStyle } from '@/types/qr';
import { SILHOUETTE_SPECS } from '@/engines/clientQR/silhouetteData';
import { REALWORLD_DEFAULT_CTAS, REALWORLD_TEXT_STYLES } from '@/engines/clientQR/frames/realworldFrames';
import { ICONIC_50_TEXT_STYLES, ICONIC_DEFAULT_CTAS } from '@/engines/clientQR/frames/iconicSilhouetteFrames';
import { t } from '@/i18n/utils';
import { createCanvas } from '@/engines/clientQR/canvasFactory';
import {
  buildPureVectorQrSvg,
  buildPureVectorMosaicSvg,
  canBuildClientPureVectorSvg,
  captureVectorSlotLayer,
  isMosaicVectorEligible,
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

describe('Phase 3: Framed, Silhouette & Mosaic Pure-Vector SVG Engine', () => {
  describe('SvgRecorderContext2D vector recording primitives', () => {
    it('records rounded rects, arcs, ellipses, clips, gradients, masks (destination-out), shadows, text, and slot injection cleanly', () => {
      const recorded = captureVectorSlotLayer(200, 200, 't_', (slotCanvas) => {
        const out = createCanvas(300, 340);
        const ctx = out.getContext('2d')!;

        // Linear gradient + shadow
        const g = ctx.createLinearGradient(0, 0, 300, 340);
        g.addColorStop(0, '#1e3a8a');
        g.addColorStop(1, 'rgba(236, 72, 153, 0.85)');
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.25)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(10, 10, 280, 320, [16, 24, 16, 24]);
        ctx.fill();
        ctx.restore();

        // destination-out mask cutout
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(30, 30, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Clipped rotated ellipse + text
        ctx.save();
        ctx.beginPath();
        ctx.rect(20, 20, 260, 260);
        ctx.clip();
        ctx.drawImage(slotCanvas, 50, 40);
        ctx.translate(150, 300);
        ctx.font = 'bold 20px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('SCAN ME NOW', 0, 0, 220);
        ctx.restore();

        return out;
      });

      expect(recorded).not.toBeNull();
      const composed = recorded!.composeWithInnerQr('<path id="inner_qr" d="M0 0h10v10Z"/>');

      expect(composed.defsMarkup).toContain('<linearGradient id="t_1_grad_');
      expect(composed.defsMarkup).toContain('<mask id="t_1_mask_');
      expect(composed.defsMarkup).toContain('<clipPath id="t_1_cp_');
      expect(composed.bodyMarkup).toContain('<g transform="translate(50,40)"><path id="inner_qr"');
      expect(composed.bodyMarkup).toContain('<text ');
      expect(composed.bodyMarkup).toContain('SCAN ME NOW');
      expect(composed.bodyMarkup).not.toContain('<filter');
      expect(composed.bodyMarkup).not.toContain('<image');
    });
  });

  describe('Layout Frames & Combined Layout + Text/CTA Frames', () => {
    it('renders diverse layout frames (including film_strip destination-out and sdf_metaball_frame vector fallback) cleanly', () => {
      const styles = ['border', 'double_border', 'polaroid_frame', 'film_strip', 'ticket_cutout', 'brackets', 'sdf_metaball_frame', 'modern_arch'];
      for (const frame_style of styles) {
        const res = buildPureVectorQrSvg(
          makeBaseSettings({
            frame_style: frame_style as any,
            frame_color: '#1e293b',
            dots_style: 'rounded',
          })
        );
        expect(res.svgMarkup, `layout frame ${frame_style}`).toContain('<svg ');
        expect(res.svgMarkup, `layout frame ${frame_style}`).toContain('<path ');
        expect(res.svgMarkup, `layout frame ${frame_style}`).not.toContain('<image');
        expect(res.svgMarkup, `layout frame ${frame_style}`).not.toContain('<filter');
        expect(res.svgMarkup, `layout frame ${frame_style}`).not.toContain('__SVG_QR_SLOT_');
        expect(res.widthVb).toBeGreaterThan(res.modulesCount * 10);
      }

      const film = buildPureVectorQrSvg(makeBaseSettings({ frame_style: 'film_strip' as any, bg_transparent: true }));
      expect(film.svgMarkup).toContain('<mask ');
    });

    it('renders text/CTA/commercial/realworld/iconic frames and combined layout+text stacking with semantic <text>', () => {
      const textStyles = ['floating_pill', 'bottom_tab', 'speech_bubble', 'ticket_stub', 'ribbon_banner'];
      for (const text_style of textStyles) {
        const res = buildPureVectorQrSvg(
          makeBaseSettings({
            frame_style: 'border',
            text_style: text_style as any,
            frame_text: 'MENU QR',
            frame_color: '#0f172a',
            frame_text_color: '#ffffff',
            canvas_radius: 18,
            effect_shadow: 'soft',
          })
        );
        expect(res.svgMarkup).toContain('<text ');
        expect(res.svgMarkup).toContain('MENU QR');
        expect(res.svgMarkup).not.toContain('<image');
        expect(res.svgMarkup).not.toContain('<filter');
        expect(res.svgMarkup).not.toContain('__SVG_QR_SLOT_');
      }
    });

    it('renders all 46 Real-World frames cleanly as pure vectors via buildPureVectorQrSvg', () => {
      for (const style of REALWORLD_TEXT_STYLES) {
        const sublabel = t('en', `studio.frames.sublabels.${style}`, {}, '');
        const res = buildPureVectorQrSvg(
          makeBaseSettings({
            text_style: style as any,
            frame_color: '#2563eb',
            frame_text: REALWORLD_DEFAULT_CTAS[style],
            frame_sublabel: sublabel.includes('studio.frames.sublabels') ? '' : sublabel,
            dots_style: 'rounded',
          })
        );
        expect(res.svgMarkup, `realworld ${style} svg`).toContain('<svg ');
        expect(res.svgMarkup, `realworld ${style} path`).toContain('<path ');
        expect(res.svgMarkup, `realworld ${style} text`).toContain('<text ');
        expect(res.svgMarkup, `realworld ${style} no image`).not.toContain('<image');
        expect(res.svgMarkup, `realworld ${style} no filter`).not.toContain('<filter');
        expect(res.svgMarkup, `realworld ${style} no slot`).not.toContain('__SVG_QR_SLOT_');
        expect(res.svgMarkup, `realworld ${style} no NaN`).not.toContain('NaN');
        expect(res.widthVb).toBeGreaterThan(res.modulesCount * 10);

        if (style === 'tamper_authenticity_seal') {
          expect(res.svgMarkup).toContain('stroke-dasharray=');
        }
        if (style === 'hotel_door_hanger' || style === 'pet_collar_tag') {
          expect(res.svgMarkup).toContain('<mask ');
        }
        if (['quickstart_manual', 'assembly_video_box', 'software_license_card', 'business_hours_plaque', 'hardware_support_sticker'].includes(style)) {
          expect(res.svgMarkup).toContain('text-anchor="start"');
        }
      }
    });

    it('renders all 50 Iconic frames cleanly as pure vectors via buildPureVectorQrSvg', () => {
      for (const style of ICONIC_50_TEXT_STYLES) {
        const res = buildPureVectorQrSvg(
          makeBaseSettings({
            text_style: style as any,
            frame_color: '#2563eb',
            frame_text: ICONIC_DEFAULT_CTAS[style],
            dots_style: 'rounded',
          })
        );
        expect(res.svgMarkup, `iconic ${style} svg`).toContain('<svg ');
        expect(res.svgMarkup, `iconic ${style} path`).toContain('<path ');
        expect(res.svgMarkup, `iconic ${style} text`).toContain('<text ');
        expect(res.svgMarkup, `iconic ${style} no image`).not.toContain('<image');
        expect(res.svgMarkup, `iconic ${style} no filter`).not.toContain('<filter');
        expect(res.svgMarkup, `iconic ${style} no slot`).not.toContain('__SVG_QR_SLOT_');
        expect(res.svgMarkup, `iconic ${style} no NaN`).not.toContain('NaN');
        expect(res.widthVb).toBeGreaterThan(res.modulesCount * 10);

        if (style === 'charcuterie_paddle' || style === 'hardware_security_key') {
          expect(res.svgMarkup).toContain('<mask ');
        }
      }
    }, 15000);
  });

  describe('Silhouette Camouflage Pure-Vector SVG (all 24 styles)', () => {
    it('renders every silhouette style cleanly as pure vectors across clean, tinted, and sticker surfaces', () => {
      const silIds = Object.keys(SILHOUETTE_SPECS) as SilhouetteStyle[];
      expect(silIds.length).toBeGreaterThanOrEqual(24);

      for (const sil of silIds) {
        const res = buildPureVectorQrSvg(
          makeBaseSettings({
            silhouette_style: sil,
            silhouette_surface: sil === 'coffee_cup' ? 'tinted' : sil === 'thumbs_up' ? 'sticker' : 'clean',
            silhouette_outline: true,
            dots_style: 'rounded',
          })
        );
        expect(res.svgMarkup, `silhouette ${sil}`).toContain('<svg ');
        expect(res.svgMarkup, `silhouette ${sil}`).toContain('<path ');
        expect(res.svgMarkup, `silhouette ${sil}`).not.toContain('<image');
        expect(res.svgMarkup, `silhouette ${sil}`).not.toContain('<filter');
        expect(res.svgMarkup, `silhouette ${sil}`).not.toContain('__SVG_QR_SLOT_');
      }

      // Transparent silhouette SVG
      const transpSil = buildPureVectorQrSvg(
        makeBaseSettings({
          silhouette_style: 'heart_bloom',
          bg_transparent: true,
        })
      );
      expect(transpSil.svgMarkup).toContain('<svg ');
      expect(transpSil.svgMarkup).not.toContain('<image');
    });
  });

  describe('Mosaic & Glass-Mosaic Halftone Pure-Vector SVG', () => {
    it('emits pure <rect> + <path> tiles/pips/eyes with zero <image> and honors contrast-protected alignment', () => {
      const mosaicSettings = makeBaseSettings({
        halftone_mode: 'mosaic',
        halftone_preset: 'wifi_waves',
        halftone_pip_shape: 'circle',
        eye_frame_style: 'rounded',
        eyeball_style: 'circle',
      });
      expect(isMosaicVectorEligible(mosaicSettings)).toBe(true);
      expect(canBuildClientPureVectorVectorSafe(mosaicSettings)).toBe(true);

      // Inject deterministic non-uniform N×N RGB sample grid to test multi-luminance mosaic emission
      const n = 29;
      const cellRgb = new Uint8Array(n * n * 3);
      for (let i = 0; i < n * n; i++) {
        cellRgb[i * 3] = (i * 19) % 255;
        cellRgb[i * 3 + 1] = (i * 37) % 255;
        cellRgb[i * 3 + 2] = 200;
      }

      const res = buildPureVectorMosaicSvg(mosaicSettings, {
        preSampledCellRgb: { size: n, rgb: cellRgb },
      });
      expect(res.svgMarkup).toContain('<svg ');
      expect(res.svgMarkup).toContain('<rect ');
      expect(res.svgMarkup).toContain('<path ');
      expect(res.svgMarkup).not.toContain('<image');
      expect(res.svgMarkup).not.toContain('<filter');

      const glassRes = buildPureVectorQrSvg(
        makeBaseSettings({
          halftone_mode: 'glass_mosaic',
          halftone_mask_type: 'monogram',
          halftone_monogram_text: 'QR',
          halftone_bleed_quiet_zone: false,
        })
      );
      expect(glassRes.svgMarkup).toContain('fill-opacity="0.28"');
      expect(glassRes.svgMarkup).not.toContain('<image');
    });
  });

  describe('useDownloadHandlers end-to-end Phase 3 SVG exports (0 fetch)', () => {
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

      fetchMock = vi.fn().mockRejectedValue(new Error('Network should never be called in Phase 3 pure SVG tests'));
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      URL.createObjectURL = vi.fn((blob: Blob) => {
        createdBlobs.push(blob);
        return `blob:phase3-${createdBlobs.length}`;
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
        customFilename: 'phase3-svg',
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

    it('downloads framed+text, silhouette, and mosaic single & batch SVGs 100% locally with zero fetch() calls', async () => {
      const { result } = renderHook(() => useDownloadHandlers());

      // 1. Combined Layout Frame + Text Frame single SVG
      act(() => {
        useQRStore.getState().updateSettings({
          frame_style: 'polaroid_frame',
          text_style: 'floating_pill',
          frame_text: 'LOCAL VECTOR',
        });
      });
      await act(async () => {
        await result.current.handleDownloadCustom();
      });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(await createdBlobs[0].text()).toContain('LOCAL VECTOR');

      // 2. Silhouette batch ZIP (3 rows)
      act(() => {
        useQRStore.getState().updateSettings({
          frame_style: 'none',
          text_style: 'none',
          silhouette_style: 'coffee_cup',
        });
        useQRStore.getState().setBatchData(
          [
            { url: 'https://a.test', label: 'Cup_A' },
            { url: 'https://b.test', label: 'Cup_B' },
            { url: 'https://c.test', label: 'Cup_C' },
          ],
          ['url', 'label'],
          'url',
          'label'
        );
      });
      await act(async () => {
        await result.current.handleBatchDownload();
      });
      expect(fetchMock).not.toHaveBeenCalled();
      const zipStr = new TextDecoder('latin1').decode(await createdBlobs[1].arrayBuffer());
      expect(zipStr).toContain('Cup_A.svg');
      expect(zipStr).toContain('Cup_B.svg');
      expect(zipStr).toContain('Cup_C.svg');

      // 3. Mosaic Halftone single SVG
      act(() => {
        useQRStore.getState().updateSettings({
          silhouette_style: 'none',
          halftone_mode: 'mosaic',
          halftone_preset: 'heart_pulse',
          eye_frame_style: 'rounded',
          eyeball_style: 'rounded',
        });
      });
      await act(async () => {
        await result.current.handleDownloadCustom();
      });
      expect(fetchMock).not.toHaveBeenCalled();
      const mosaicSvg = await createdBlobs[2].text();
      expect(mosaicSvg).toContain('<rect ');
      expect(mosaicSvg).not.toContain('<image');
    });
  });
});

function canBuildClientPureVectorVectorSafe(settings: QRSettings): boolean {
  return canBuildClientPureVectorSvg(settings);
}
