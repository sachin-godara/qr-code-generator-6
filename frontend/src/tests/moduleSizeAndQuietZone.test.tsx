import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { FramesPanel } from '@/react/panels/FramesPanel';
import { DownloadPanel } from '@/react/panels/DownloadPanel';
import { AdvancedPanel } from '@/react/panels/AdvancedPanel';
import { useQRStore } from '@/store/useQRStore';
import { useDownloadStore } from '@/store/useDownloadStore';
import { calculateScannability } from '@/utils/scannability';
import { copyQRToClipboard, downloadQR, fetchQRPreview } from '@/services/qrApi';
import { buildCanvasQRConfig } from '@/engines/clientQR/configBuilder';
import { clearLogoAreaModules, isModuleInLogoClearZone } from '@/engines/clientQR/qrMatrix';
import { fitFontSize } from '@/engines/clientQR/frameEngine';
import { renderQRToCanvas } from '@/engines/clientQR/canvasRenderer';
import { DEFAULT_QR_SETTINGS } from '@/types/qr';

describe('Module Size (box_size) & Quiet Zone (quiet_zone) Regressions', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useQRStore.getState().resetSettings();
    useDownloadStore.getState().setDownloadSize(1024);
    useDownloadStore.getState().setDownloadFormat('PNG');
  });

  it('FramesPanel labels frame_border as Border Thickness rather than Quiet Zone', () => {
    useQRStore.getState().updateSettings({ frame_style: 'border', frame_border: 14 });
    render(<FramesPanel />);

    expect(screen.getByText('Border Thickness')).toBeInTheDocument();
    expect(screen.queryByText(/Quiet Zone/i)).not.toBeInTheDocument();
  });

  it('DownloadPanel warns when quiet_zone < 4 and stays silent when quiet_zone >= 4', () => {
    useQRStore.getState().updateSettings({
      error_correction: 'H',
      logo_size_ratio: 0.15,
      logo_clear_size: 0.5,
      quiet_zone: 6,
    });
    const { rerender } = render(<DownloadPanel />);
    expect(screen.queryByText(/quiet zone|scannability/i)).not.toBeInTheDocument();

    act(() => {
      useQRStore.getState().updateSettings({ quiet_zone: 2 });
    });
    rerender(<DownloadPanel />);
    expect(screen.getByText(/Quiet zone below 4 modules/i)).toBeInTheDocument();
  });

  it('calculateScannability penalizes tight quiet_zone (< 4) cleanly without duplicate margin issues', () => {
    const standard = calculateScannability({ ...DEFAULT_QR_SETTINGS, quiet_zone: 4 });
    expect(standard.score).toBe(100);
    expect(standard.issues).toHaveLength(0);

    const tight = calculateScannability({ ...DEFAULT_QR_SETTINGS, quiet_zone: 2 });
    expect(tight.score).toBe(92);
    expect(tight.issues.some((i) => /Quiet zone below 4/i.test(i))).toBe(true);

    const zeroMargin = calculateScannability({ ...DEFAULT_QR_SETTINGS, quiet_zone: 0 });
    expect(zeroMargin.score).toBe(80);
    expect(zeroMargin.issues.some((i) => /Quiet zone below 2/i.test(i))).toBe(true);

    const silZeroMargin = calculateScannability({
      ...DEFAULT_QR_SETTINGS,
      silhouette_style: 'circle',
      quiet_zone: 0,
    });
    const marginIssues = silZeroMargin.issues.filter((i) => /quiet\s*zone|margin/i.test(i));
    expect(marginIssues.length).toBeLessThanOrEqual(1);
  });

  it('qrApi forwards user box_size to preview, download, and clipboard endpoints', async () => {
    const mockFetch = vi.fn().mockImplementation(async () => ({
      ok: true,
      blob: async () => new Blob(['png-data'], { type: 'image/png' }),
    }));
    vi.stubGlobal('fetch', mockFetch);

    // Mock navigator.clipboard + ClipboardItem for copyQRToClipboard
    vi.stubGlobal('ClipboardItem', class MockClipboardItem {
      constructor(public items: Record<string, Blob>) {}
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { write: vi.fn().mockResolvedValue(undefined) },
    });

    const settings22 = { ...DEFAULT_QR_SETTINGS, box_size: 22 };
    await fetchQRPreview(settings22);
    const previewBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(previewBody.box_size).toBe(22);

    // Prevent DOM anchor click errors during download test
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreate(tag);
      if (tag === 'a') el.click = vi.fn();
      return el;
    });
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock'),
      revokeObjectURL: vi.fn(),
    });

    await downloadQR({ ...DEFAULT_QR_SETTINGS, box_size: 24 }, 'png', 1024, false);
    const dlBody = JSON.parse(mockFetch.mock.calls[1][1].body);
    expect(dlBody.box_size).toBe(24);
    expect(dlBody.target_size).toBe(1024);

    await downloadQR({ ...DEFAULT_QR_SETTINGS, box_size: 16 }, 'png', 0, true);
    const dlNativeBody = JSON.parse(mockFetch.mock.calls[2][1].body);
    expect(dlNativeBody.box_size).toBe(16);
    expect(dlNativeBody.target_size).toBeNull();

    await copyQRToClipboard({ ...DEFAULT_QR_SETTINGS, box_size: 18 }, 800, true);
    const copyBody = JSON.parse(mockFetch.mock.calls[3][1].body);
    expect(copyBody.box_size).toBe(18);
  });

  it('AdvancedPanel shows quiet-zone alert only below 4 and updates live native px + Use Native toggle', () => {
    useQRStore.getState().updateSettings({
      error_correction: 'H',
      quiet_zone: 6,
      box_size: 10,
      contentData: 'https://example.com',
    });
    const { rerender } = render(<AdvancedPanel />);
    expect(screen.queryByText(/Below 4 modules/i)).not.toBeInTheDocument();
    expect(screen.getByText(/10px · 410×410px/)).toBeInTheDocument();

    act(() => {
      useQRStore.getState().updateSettings({ quiet_zone: 2, box_size: 20 });
    });
    rerender(<AdvancedPanel />);
    expect(screen.getByText(/Below 4 modules/i)).toBeInTheDocument();
    expect(screen.getByText(/20px · 660×660px/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Use Native' }));
    expect(useDownloadStore.getState().downloadSize).toBe(0);
    expect(screen.getByText('Native On')).toBeInTheDocument();
  });

  it('DownloadPanel offers Native preset button using native box_size dimensions', () => {
    useQRStore.getState().updateSettings({ box_size: 15, quiet_zone: 4, contentData: 'https://example.com' });
    render(<DownloadPanel />);
    fireEvent.click(screen.getByRole('button', { name: 'Native' }));
    expect(useDownloadStore.getState().downloadSize).toBe(0);
    expect(screen.getByText(/Native \(495 x 495 px\)/)).toBeInTheDocument();
  });

  it('configBuilder defaults boxSize to 10 matching backend default', () => {
    const partial = { ...DEFAULT_QR_SETTINGS, box_size: undefined as unknown as number };
    const cfg = buildCanvasQRConfig(partial);
    expect(cfg.boxSize).toBe(10);
  });

  it('qrMatrix clearLogoAreaModules accounts for actual quietZone instead of hardcoded 8', () => {
    expect(isModuleInLogoClearZone(14, 19, 29, 0.25, 0.0, 0)).toBe(false);
    expect(isModuleInLogoClearZone(14, 19, 29, 0.25, 0.0, 10)).toBe(true);

    const makeGrid = () => Array.from({ length: 29 }, () => Array(29).fill(true));
    const g0 = makeGrid();
    const g10 = makeGrid();
    clearLogoAreaModules(g0, 29, 0.25, 0.0, 0);
    clearLogoAreaModules(g10, 29, 0.25, 0.0, 10);

    const cleared0 = g0.flat().filter((v) => !v).length;
    const cleared10 = g10.flat().filter((v) => !v).length;
    expect(cleared10).toBeGreaterThan(cleared0);
  });

  it('canvasRenderer keeps framed aspect/dimensions invariant across boxSize 2, 10, and 30 at targetSize=800', () => {
    const sizes: Record<number, { w: number; h: number }> = {};
    for (const bs of [2, 10, 30]) {
      const cfg = buildCanvasQRConfig(
        {
          ...DEFAULT_QR_SETTINGS,
          box_size: bs,
          quiet_zone: 4,
          frame_style: 'border',
          text_style: 'bottom_tab',
          frame_text: 'SCAN ME',
        },
        { targetSize: 800 }
      );
      const res = renderQRToCanvas(cfg);
      sizes[bs] = { w: res.canvas.width, h: res.canvas.height };
    }
    expect(sizes[2].h).toBe(800);
    expect(Math.abs(sizes[2].w - sizes[10].w)).toBeLessThanOrEqual(8);
    expect(sizes[30]).toEqual(sizes[10]);
  });

  it('canvasRenderer never clips quiet zone when noStretching=true and targetSize < QR size', () => {
    const cfg = buildCanvasQRConfig(
      {
        ...DEFAULT_QR_SETTINGS,
        box_size: 10,
        quiet_zone: 4,
      },
      { targetSize: 20, noStretching: true }
    );
    const res = renderQRToCanvas(cfg);
    expect(res.canvas.width).toBeGreaterThanOrEqual(29);
    expect(res.canvas.height).toBeGreaterThanOrEqual(29);
  });

  it('canvasRenderer clamps unframed canvasRadius to prevent finder clipping at tight quietZone', () => {
    const roundRectCalls: number[] = [];
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, ...args: any[]) {
      const ctx = origGetContext.apply(this, args as any);
      if (ctx && !(ctx as any).__spiedRoundRect) {
        (ctx as any).__spiedRoundRect = true;
        const origRR = ctx.roundRect?.bind(ctx);
        ctx.roundRect = ((x: number, y: number, w: number, h: number, r: any) => {
          if (typeof r === 'number') roundRectCalls.push(r);
          return origRR ? origRR(x, y, w, h, r) : undefined;
        }) as any;
      }
      return ctx;
    });

    const cfg = buildCanvasQRConfig({
      ...DEFAULT_QR_SETTINGS,
      box_size: 10,
      quiet_zone: 0,
      canvas_radius: 60,
      outer_border_width: 0,
    });
    renderQRToCanvas(cfg);

    // At quietZone=0 and outerBorderWidth=0, unframed radius must be clamped to 0
    expect(roundRectCalls.length).toBeGreaterThan(0);
    expect(roundRectCalls.every((r) => r === 0)).toBe(true);
  });

  it('fitFontSize allows scaled small fonts without jumping up to 12', () => {
    const mockCtx = {
      font: '',
      measureText: (txt: string) => ({ width: txt.length * 4 }),
    } as unknown as CanvasRenderingContext2D;

    const size = fitFontSize(mockCtx, 'HI', 200, 8, 'Outfit (Modern)');
    expect(size).toBe(8);
  });

  it('configBuilder forwards logo_clear_size including 0 and -1 without coercing to 0.5', () => {
    expect(buildCanvasQRConfig({ ...DEFAULT_QR_SETTINGS, logo_clear_size: -1 }).logoClearSize).toBe(-1);
    expect(buildCanvasQRConfig({ ...DEFAULT_QR_SETTINGS, logo_clear_size: 0 }).logoClearSize).toBe(0);
    expect(buildCanvasQRConfig({ ...DEFAULT_QR_SETTINGS, logo_clear_size: 2.0 }).logoClearSize).toBe(2.0);
  });

  it('renderQRToCanvas honors logoClearSize in standard and halftone modes', () => {
    const drawCounts: number[] = [];
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, ...args: any[]) {
      const ctx = origGetContext.apply(this, args as any) as CanvasRenderingContext2D | null;
      if (ctx && !(ctx as any).__spiedClearCount) {
        (ctx as any).__spiedClearCount = true;
        const origFillRect = ctx.fillRect.bind(ctx);
        const origArc = ctx.arc.bind(ctx);
        ctx.fillRect = ((x: number, y: number, w: number, h: number) => {
          if (drawCounts.length > 0 && w === 10 && h === 10) {
            drawCounts[drawCounts.length - 1] += 1;
          }
          return origFillRect(x, y, w, h);
        }) as any;
        ctx.arc = ((...arcArgs: any[]) => {
          if (drawCounts.length > 0) {
            drawCounts[drawCounts.length - 1] += 1;
          }
          return (origArc as any)(...arcArgs);
        }) as any;
      }
      return ctx;
    });

    const mockLogo = { width: 64, height: 64 } as unknown as HTMLImageElement;

    const countStandardDraws = (logoClearSize: number) => {
      drawCounts.push(0);
      const cfg = buildCanvasQRConfig(
        {
          ...DEFAULT_QR_SETTINGS,
          box_size: 10,
          quiet_zone: 4,
          dots_style: 'square',
          logo_size_ratio: 0.22,
          logo_clear_size: logoClearSize,
          logo_card_shape: 'None',
        },
        { logoImage: mockLogo }
      );
      renderQRToCanvas(cfg);
      return drawCounts[drawCounts.length - 1];
    };

    const stdOverlap = countStandardDraws(-1);
    const stdTight = countStandardDraws(0);
    const stdWide = countStandardDraws(2.0);
    expect(stdOverlap).toBeGreaterThan(stdTight);
    expect(stdTight).toBeGreaterThan(stdWide);

    const countHalftoneDraws = (logoClearSize: number) => {
      drawCounts.push(0);
      const cfg = buildCanvasQRConfig(
        {
          ...DEFAULT_QR_SETTINGS,
          box_size: 10,
          quiet_zone: 4,
          halftone_mode: 'smooth',
          halftone_preset: 'radial_glow',
          halftone_pip_shape: 'circle',
          logo_size_ratio: 0.22,
          logo_clear_size: logoClearSize,
          logo_card_shape: 'None',
        },
        { logoImage: mockLogo }
      );
      renderQRToCanvas(cfg);
      return drawCounts[drawCounts.length - 1];
    };

    const htOverlap = countHalftoneDraws(-1);
    const htTight = countHalftoneDraws(0);
    const htWide = countHalftoneDraws(2.0);
    expect(htOverlap).toBeGreaterThan(htTight);
    expect(htTight).toBeGreaterThan(htWide);
  });
});
