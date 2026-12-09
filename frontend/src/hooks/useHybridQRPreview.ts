import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { QRSettings } from "@/types/qr";
import { renderQRFromSettings } from "@/engines/clientQR";
import { canvasToBlob } from "@/engines/clientQR/canvasFactory";
import { fetchQRPreview } from "@/services/qrApi";
import { useSmartQRSettingsDebounce } from "@/hooks/useDebounce";
import { useDownloadStore } from "@/store/useDownloadStore";
import { yieldToMain } from "@/utils/yieldToMain";

export interface HybridQRPreviewResult {
  imageUrl?: string;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  renderTimeMs: number;
  isClientRendered: boolean;
}

/**
 * Hybrid QR Preview Hook:
 * 1. Renders instantaneously in-browser using the high-performance Canvas 2D client engine (<2ms).
 * 2. Operates 100% offline without network roundtrips.
 * 3. Gracefully and seamlessly falls back to Python FastAPI server preview if client canvas is unavailable.
 */
export function useHybridQRPreview(settings: QRSettings): HybridQRPreviewResult {
  const downloadSize = useDownloadStore((s) => s.downloadSize);
  const [clientImageUrl, setClientImageUrl] = useState<string | null>(null);
  const [clientError, setClientError] = useState<boolean>(false);
  const [isClientRendering, setIsClientRendering] = useState<boolean>(true);
  const [renderTimeMs, setRenderTimeMs] = useState<number>(0);
  const renderSeqRef = useRef<number>(0);
  const hasPaintedInitialRef = useRef<boolean>(false);

  // Exclude animation-only fields from triggering expensive 800px static PNG re-renders
  const staticRenderSig = useMemo(() => {
    const { animation_style: _s, animation_speed: _sp, ...staticPart } = settings;
    return JSON.stringify(staticPart);
  }, [settings]);

  // Debounced settings for server fallback if needed
  const debouncedSettings = useSmartQRSettingsDebounce(settings, 150);

  // Server fallback query - only triggered if client rendering ever fails
  const {
    data: serverData,
    isLoading: isServerLoading,
    isError: isServerError,
    isFetching: isServerFetching,
  } = useQuery({
    queryKey: ["qr-code-server-fallback", debouncedSettings, downloadSize],
    queryFn: ({ signal }) => fetchQRPreview(debouncedSettings, signal),
    staleTime: 1000 * 60 * 5,
    placeholderData: keepPreviousData,
    enabled: clientError,
  });

  useEffect(() => {
    const seq = ++renderSeqRef.current;
    setIsClientRendering(true);

    // When Native mode (downloadSize === 0) is active, render at exact unscaled native box_size resolution;
    // otherwise render at crisp 800px HiDPI resolution for standard & Retina displays.
    const renderOptions = downloadSize === 0 ? {} : { targetSize: 800 };
    let cancelled = false;

    const runRender = async () => {
      if (hasPaintedInitialRef.current) {
        await yieldToMain();
      }
      hasPaintedInitialRef.current = true;
      if (cancelled || seq !== renderSeqRef.current) return;
      try {
        const res = await renderQRFromSettings(settings, renderOptions);
        if (cancelled || seq !== renderSeqRef.current) return;
        let url = res.dataUrl;
        if (!url && res.canvas) {
          try {
            const blob = await canvasToBlob(res.canvas, 'image/png');
            url = URL.createObjectURL(blob);
          } catch (blobErr) {
            console.warn("[useHybridQRPreview] Blob URL fallback failed:", blobErr);
          }
        }

        if (url) {
          setClientImageUrl(url);
          setRenderTimeMs(res.renderTimeMs);
          setClientError(false);
          setIsClientRendering(false);
        } else {
          console.warn("[useHybridQRPreview] No dataUrl or blob generated, falling back to server");
          setClientError(true);
          setIsClientRendering(false);
        }
      } catch (err) {
        console.warn("[useHybridQRPreview] Client render failed, triggering server fallback:", err);
        if (!cancelled && seq === renderSeqRef.current) {
          setClientError(true);
          setIsClientRendering(false);
        }
      }
    };

    runRender();
    return () => {
      cancelled = true;
    };
  }, [staticRenderSig, downloadSize]);

  // Compute final state
  const isClientRendered = !clientError && Boolean(clientImageUrl);
  const imageUrl = isClientRendered ? (clientImageUrl as string) : serverData?.url;
  const isLoading = clientError ? isServerLoading : (!clientImageUrl && isClientRendering);
  const isFetching = clientError ? isServerFetching : isClientRendering;
  const isError = clientError && isServerError;

  return {
    imageUrl,
    isLoading,
    isFetching,
    isError,
    renderTimeMs,
    isClientRendered,
  };
}
