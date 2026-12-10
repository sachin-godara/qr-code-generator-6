import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QRPreviewDisplay } from '@/react/preview/QRPreviewDisplay';
import { MobileBottomBar } from '@/react/preview/MobileBottomBar';
import { ensureStudioFontsLoaded } from '@/utils/loadStudioFonts';
import { DownloadPanel } from '@/react/panels/DownloadPanel';
import { TemplatesPanel } from '@/react/panels/TemplatesPanel';
import { useDownloadStore } from '@/store/useDownloadStore';
import { useQRStore } from '@/store/useQRStore';
import type { AnimationStyle } from '@/types/qr';

describe('QRPreviewDisplay live animated canvas mounting', () => {
  let drawImageSpy: ReturnType<typeof vi.fn>;
  let fillRectSpy: ReturnType<typeof vi.fn>;
  let getContextSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.restoreAllMocks();
    useQRStore.getState().resetSettings();

    drawImageSpy = vi.fn();
    fillRectSpy = vi.fn();
    const fakeCtx = {
      fillRect: fillRectSpy,
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      roundRect: vi.fn(),
      rect: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      clip: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      drawImage: drawImageSpy,
      fillText: vi.fn(),
      measureText: (txt: string) => ({ width: txt.length * 8 }),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h,
      }),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h,
      }),
      putImageData: vi.fn(),
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      lineCap: 'butt',
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetY: 0,
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
    };

    getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => fakeCtx as any);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => 'data:image/png;base64,mock');
  });

  it.each<Exclude<AnimationStyle, 'none'>>([
    'equalizer_pulse',
    'orbiting_seal',
    'liquid_shimmer',
    'heartbeat_pulse',
    'cyber_glitch',
  ])('renders %s directly into the mounted visible canvas element', async (animStyle) => {
    useQRStore.getState().updateSettings({
      animation_style: animStyle,
      animation_speed: 'normal',
      preset_logo: 'None',
      logo_image: null,
    });

    const { container } = render(
      <QRPreviewDisplay
        imageUrl="data:image/png;base64,static"
        alt="Live GIF Preview"
        className="w-full aspect-square max-w-[300px]"
      />
    );

    const canvasEl = container.querySelector('canvas') as HTMLCanvasElement;
    expect(canvasEl).not.toBeNull();

    await waitFor(() => {
      expect(canvasEl.className).toContain('block');
      expect(canvasEl.className).not.toContain('hidden');
      expect(canvasEl.width).toBeGreaterThanOrEqual(440);
      expect(canvasEl.height).toBeGreaterThanOrEqual(440);
      expect(container.querySelector('img')).toBeNull();
    });

    if (animStyle === 'equalizer_pulse') {
      expect(canvasEl.className).not.toContain('aspect-square');
      expect(canvasEl.style.aspectRatio).toBe(`${canvasEl.width} / ${canvasEl.height}`);
    } else {
      expect(drawImageSpy.mock.calls.length + fillRectSpy.mock.calls.length).toBeGreaterThan(0);
    }
  });

  it('strips both w-full and h-full when non-square equalizer_pulse canvas mounts inside mobile container', async () => {
    useQRStore.getState().updateSettings({
      animation_style: 'equalizer_pulse',
      preset_logo: 'None',
      logo_image: null,
    });

    const { container } = render(
      <QRPreviewDisplay
        imageUrl="data:image/png;base64,static"
        alt="Mobile Equalizer"
        className="w-full h-full object-contain"
      />
    );

    const canvasEl = container.querySelector('canvas') as HTMLCanvasElement;
    await waitFor(() => {
      expect(canvasEl.className).toContain('block');
    });
    const tokens = canvasEl.className.split(/\s+/);
    expect(tokens).not.toContain('h-full');
    expect(tokens).not.toContain('w-full');
    expect(tokens).not.toContain('aspect-square');
    expect(tokens).toContain('max-w-full');
    expect(tokens).toContain('max-h-full');
  });

  it('skips duplicate animation work inside display:none containers and does not rebuild cache on pause toggle', async () => {
    useQRStore.getState().updateSettings({
      animation_style: 'liquid_shimmer',
      preset_logo: 'None',
      logo_image: null,
    });

    // Hidden container (simulates MobileBottomBar on desktop or DesktopPreviewPane on mobile)
    render(
      <div style={{ display: 'none' }}>
        <QRPreviewDisplay alt="Hidden Preview" className="w-full h-full" />
      </div>
    );

    // Wait briefly so any eager async render would have fired
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(drawImageSpy).not.toHaveBeenCalled();

    // Visible preview: toggling isPaused must pause without re-building base QR canvas
    const { rerender } = render(
      <QRPreviewDisplay alt="Visible Preview" className="w-full aspect-square" isPaused={false} />
    );
    await waitFor(() => {
      expect(drawImageSpy).toHaveBeenCalled();
    });
    const callsAfterMount = getContextSpy.mock.calls.length;

    rerender(
      <QRPreviewDisplay alt="Visible Preview" className="w-full aspect-square" isPaused={true} />
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    const callsAfterPause = getContextSpy.mock.calls.length;
    expect(callsAfterPause).toBe(callsAfterMount);
  });

  it('shows Download GIF CTA button (not Download PDF) and auto-switches format when selecting GIF templates', () => {
    useDownloadStore.getState().setDownloadFormat('GIF');
    useDownloadStore.getState().setDownloadSize(560);

    const { unmount } = render(<DownloadPanel />);
    const ctaBtn = screen.getByRole('button', { name: /Download GIF \(560px\)/i });
    expect(ctaBtn).toBeDefined();
    unmount();

    useDownloadStore.getState().setDownloadFormat('PNG');
    useDownloadStore.getState().setDownloadSize(2048);
    render(<TemplatesPanel />);
    const neonCard = screen.getByText('Neon Synthwave GIF').closest('button');
    expect(neonCard).not.toBeNull();
    fireEvent.click(neonCard!);
    expect(useDownloadStore.getState().downloadFormat).toBe('GIF');
    expect(useDownloadStore.getState().downloadSize).toBeLessThanOrEqual(1024);
  });

  it('sets explicit 128x128 dimensions and fetchPriority=high on mobile preview and injects studio fonts idempotently', () => {
    render(
      <MobileBottomBar
        isLoading={false}
        isFetching={false}
        isError={false}
        imageUrl="data:image/png;base64,mobile"
        handleFullscreen={vi.fn()}
        mobileMainTab="content"
        setMobileMainTab={vi.fn()}
        showMiniPreview={false}
        isClientRendered={true}
      />
    );

    const mobileImg = screen.getByAltText('QR Preview') as HTMLImageElement;
    expect(mobileImg.getAttribute('width')).toBe('128');
    expect(mobileImg.getAttribute('height')).toBe('128');
    expect(mobileImg.getAttribute('fetchpriority')).toBe('high');

    ensureStudioFontsLoaded();
    ensureStudioFontsLoaded();
    expect(document.querySelectorAll('link[data-studio-fonts="true"]').length).toBe(1);
  });

  it('still mounts animated canvas when Element.prototype.checkVisibility rejects hidden canvas elements', async () => {
    const proto = Element.prototype as Element & { checkVisibility?: () => boolean };
    const hadCheckVisibility = Object.prototype.hasOwnProperty.call(proto, 'checkVisibility');
    const origCheckVisibility = proto.checkVisibility;

    proto.checkVisibility = function checkVisibilityMock(this: Element) {
      let cur: Element | null = this;
      while (cur) {
        if (cur instanceof HTMLElement) {
          if (cur.classList.contains('hidden') || getComputedStyle(cur).display === 'none') {
            return false;
          }
        }
        cur = cur.parentElement;
      }
      return true;
    };

    try {
      useQRStore.getState().updateSettings({
        animation_style: 'liquid_shimmer',
        preset_logo: 'None',
        logo_image: null,
      });

      const { container } = render(
        <MobileBottomBar
          isLoading={false}
          isFetching={false}
          isError={false}
          imageUrl="data:image/png;base64,mobile"
          handleFullscreen={vi.fn()}
          mobileMainTab="content"
          setMobileMainTab={vi.fn()}
          showMiniPreview={false}
          isClientRendered={true}
        />
      );

      const canvasEl = container.querySelector('canvas') as HTMLCanvasElement;
      expect(canvasEl).not.toBeNull();
      await waitFor(() => {
        expect(canvasEl.className).toContain('block');
        expect(canvasEl.className).not.toContain('hidden');
      });

      const liveGifBtn = screen.getByRole('button', { name: /Pause Motion/i });
      expect(liveGifBtn).toBeDefined();
      fireEvent.click(liveGifBtn);
      expect(screen.getByRole('button', { name: /Resume Motion/i })).toBeDefined();
    } finally {
      if (hadCheckVisibility) {
        proto.checkVisibility = origCheckVisibility;
      } else {
        delete proto.checkVisibility;
      }
    }
  });
});
