import { useState, type RefObject } from "react";
import {
  Columns2,
  Download,
  Expand,
  Loader2,
  Pause,
  Play,
  Scan,
  Share2,
  WifiOff,
  ZoomIn,
} from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useDownloadHandlers } from "@/hooks/useDownloadHandlers";
import { useTranslation } from "@/i18n/useTranslation";
import { estimateNativeQRPixelSize } from "@/engines/clientQR";
import { QRPreviewDisplay } from "./QRPreviewDisplay";

interface DesktopPreviewPaneProps {
  previewRef: RefObject<HTMLDivElement | null>;
  previewBg: "white" | "light" | "dark" | "transparent";
  setPreviewBg: (bg: "white" | "light" | "dark" | "transparent") => void;
  zoomLevel: number;
  setZoomLevel: (zoom: number) => void;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  imageUrl?: string;
  isComparing: boolean;
  setIsComparing: (comparing: boolean) => void;
  handleFullscreen: () => void;
  handleShare: () => void;
  renderTimeMs?: number;
  isClientRendered?: boolean;
  forcePaused?: boolean;
}

export function DesktopPreviewPane({
  previewRef,
  previewBg,
  setPreviewBg,
  zoomLevel,
  setZoomLevel,
  isLoading,
  isFetching,
  isError,
  imageUrl,
  isComparing,
  setIsComparing,
  handleFullscreen,
  handleShare,
  renderTimeMs,
  isClientRendered,
  forcePaused = false,
}: DesktopPreviewPaneProps) {
  const { t } = useTranslation();
  const { settings } = useQRStore();
  const { downloadFormat, downloadSize, isDownloading } = useDownloadStore();
  const { handleDownloadCustom } = useDownloadHandlers();
  const [isAnimPaused, setIsAnimPaused] = useState(false);

  const isAnimated = Boolean(settings.animation_style && settings.animation_style !== "none");
  const nativeEstimate = estimateNativeQRPixelSize(
    settings.contentData || "https://example.com",
    settings.error_correction || "M",
    settings.quiet_zone ?? 4,
    settings.box_size ?? 10
  );
  let targetResolution = `${downloadSize}x${downloadSize}`;
  if (downloadFormat === "SVG") targetResolution = "Vector (SVG)";
  else if (downloadFormat === "PDF") targetResolution = "Print (PDF)";
  else if (downloadFormat === "GIF") {
    const gSize = Math.min(1024, Math.max(320, downloadSize || 560));
    targetResolution = `Animated GIF (${gSize}px)`;
  } else if (downloadSize === 0) {
    targetResolution = `${t("studio.download.nativePreset", {}, "Native")} (${nativeEstimate.nativePx}x${nativeEstimate.nativePx})`;
  }

  // Compute approximate print size at 300 DPI
  const activePx = downloadSize === 0 ? nativeEstimate.nativePx : downloadSize;
  const printSizeCm = downloadFormat === "PNG" ? ((activePx / 300) * 2.54).toFixed(1) : null;

  // Derive a subtle ambient glow color from the dots color
  const dotsColor = settings.dots_color || "#18181b";
  const r = parseInt(dotsColor.slice(1, 3), 16) || 24;
  const g = parseInt(dotsColor.slice(3, 5), 16) || 24;
  const b = parseInt(dotsColor.slice(5, 7), 16) || 27;
  const glowColor = `rgba(${r}, ${g}, ${b}, 0.18)`;

  return (
    <div className="lg:col-span-5 lg:sticky lg:top-20 relative" ref={previewRef}>
      <div className="bg-surface-container-lowest rounded-xl p-4 md:p-5 surface-ring space-y-3.5 relative z-10">

        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface font-display">{t("studio.preview.livePreview") || "Live Preview"}</div>
          {isAnimated && (
            <button
              type="button"
              onClick={() => setIsAnimPaused((p) => !p)}
              className="px-2.5 py-1 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-on-surface text-[10px] font-bold flex items-center gap-1 tracking-wider uppercase transition-colors"
              title={isAnimPaused ? (t("studio.animation.resume", {}, "Resume Motion")) : (t("studio.animation.pause", {}, "Pause Motion"))}
            >
              {isAnimPaused ? (
                <Play className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Pause className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
              )}
              <span>{t("studio.animation.liveGifBadge", {}, "LIVE GIF")}</span>
            </button>
          )}
        </div>

        {/* QR Preview Surface */}
        <div
          id="qr-preview-container"
          className={`flex flex-col items-center justify-center relative overflow-hidden group p-5 rounded-lg qr-ambient-ring transition-colors duration-300 ${previewBg === 'dark' ? 'bg-[#18181b]' : previewBg === 'transparent' ? 'bg-[#f3f4f6]' : 'bg-[#F4F4F5]'}`}
          style={{
            "--qr-glow-color": glowColor,
            ...(previewBg === 'transparent' ? {
              backgroundImage: "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
              backgroundSize: "16px 16px",
              backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
            } : {})
          } as any}
        >
          {/* Background Tester Toggle (3 distinct swatches, positioned cleanly top-left) */}
          <div className={`self-start mb-2 z-30 inline-flex rounded-full p-0.5 border gap-0.5 ${previewBg === 'dark' ? 'bg-[#27272a] border-white/10' : 'bg-surface-container-lowest border-outline-variant'}`}>
            <button onClick={() => setPreviewBg("white")} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${(previewBg === "white" || previewBg === "light") ? "bg-surface-container-lowest shadow-2xs ring-1 ring-accent" : "hover:bg-black/5 dark:hover:bg-white/10"}`} title={t("studio.preview.solidLight") || "Light Background"} aria-label={t("studio.preview.solidLight") || "Light Background"}>
              <span className="w-3.5 h-3.5 rounded-full bg-white border border-outline-variant"></span>
            </button>
            <button onClick={() => setPreviewBg("transparent")} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${previewBg === "transparent" ? "bg-surface-container-lowest shadow-2xs ring-1 ring-accent" : "hover:bg-black/5 dark:hover:bg-white/10"}`} title={t("studio.preview.transparent") || "Transparent (Checkerboard) Background"} aria-label={t("studio.preview.transparent") || "Transparent (Checkerboard) Background"}>
              <span className="w-3.5 h-3.5 rounded-full border border-outline-variant" style={{ backgroundImage: "linear-gradient(45deg, #d4d4d8 25%, transparent 25%), linear-gradient(-45deg, #d4d4d8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d4d4d8 75%), linear-gradient(-45deg, transparent 75%, #d4d4d8 75%)", backgroundSize: "8px 8px", backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px" }}></span>
            </button>
            <button onClick={() => setPreviewBg("dark")} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${previewBg === "dark" ? "bg-[#3f3f46] shadow-2xs ring-1 ring-accent" : "hover:bg-black/5 dark:hover:bg-white/10"}`} title={t("studio.preview.dark") || "Dark Background"} aria-label={t("studio.preview.dark") || "Dark Background"}>
              <span className="w-3.5 h-3.5 rounded-full bg-[#18181b] border border-black"></span>
            </button>
          </div>

          <div
            className="relative z-10 transition-transform duration-200 ease-out"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            <QRPreviewDisplay
              imageUrl={imageUrl}
              alt="QR Code Preview"
              isPaused={isAnimPaused || forcePaused}
              fetchPriority="high"
              style={downloadSize === 0 && (settings.box_size ?? 10) <= 6 ? { imageRendering: "pixelated" } : undefined}
              className={`w-full aspect-square max-w-[230px] max-h-[230px] xl:max-w-[255px] xl:max-h-[255px] object-contain mx-auto transition-all duration-300 ${isComparing ? 'grayscale contrast-125 opacity-90' : ''} ${isError ? 'opacity-40 grayscale' : ''}`}
            />

            {/* Offline / Error Overlay */}
            {isError && (
              <div className="absolute inset-0 rounded-lg overflow-hidden flex items-center justify-center pointer-events-none">
                <div className="bg-error text-white px-3 py-2 rounded-md flex flex-col items-center shadow-md">
                  <WifiOff className="w-5 h-5 mb-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">{t("studio.preview.offline") || "Offline"}</span>
                </div>
              </div>
            )}

            {/* Shimmer Overlay for Loading State */}
            {((isLoading || isFetching) && !isError && !isClientRendered) && (
              <div className="absolute inset-0 rounded-lg overflow-hidden bg-white/75 flex items-center justify-center transition-opacity duration-200 delay-150">
                <div className="absolute inset-0 skeleton-shimmer"></div>
                <Loader2 className="animate-spin text-primary w-8 h-8 relative z-10" />
              </div>
            )}

          </div>
        </div>

        {/* Segmented Controls (Labeled compact instrument toolbar) */}
        <div className="flex justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-0.5 bg-surface-container-lowest p-0.5 rounded-lg border border-outline-variant">
            <button
              type="button"
              onClick={() => setZoomLevel(1)}
              className={`h-7 px-2.5 rounded-md flex items-center justify-center gap-1 text-[11px] font-semibold transition-all duration-150 cursor-pointer ${zoomLevel === 1 ? 'bg-surface-container-low text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
              title={t("studio.preview.zoom100") || "Zoom 100%"}
              aria-label={t("studio.preview.zoom100") || "Zoom 100%"}
              aria-pressed={zoomLevel === 1}
            >
              <Scan className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.preview.toolbarZoom100", {}, "1×")}</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(2)}
              className={`h-7 px-2.5 rounded-md flex items-center justify-center gap-1 text-[11px] font-semibold transition-all duration-150 cursor-pointer ${zoomLevel === 2 ? 'bg-surface-container-low text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
              title={t("studio.preview.zoom200") || "Zoom 200%"}
              aria-label={t("studio.preview.zoom200") || "Zoom 200%"}
              aria-pressed={zoomLevel === 2}
            >
              <ZoomIn className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.preview.toolbarZoom200", {}, "2×")}</span>
            </button>

            <div className="w-[1px] h-4 bg-outline-variant mx-0.5 hidden sm:block"></div>

            <button
              type="button"
              onClick={handleFullscreen}
              className="h-7 px-2.5 rounded-md flex items-center justify-center gap-1 text-[11px] font-semibold text-on-surface-variant hover:text-on-surface transition-all duration-150 cursor-pointer"
              title={t("studio.preview.fullscreen") || "Full Screen"}
              aria-label={t("studio.preview.fullscreen") || "Full Screen"}
            >
              <Expand className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.preview.toolbarExpand", {}, "Expand")}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsComparing(!isComparing)}
              className={`h-7 px-2.5 rounded-md flex items-center justify-center gap-1 text-[11px] font-semibold transition-all duration-150 cursor-pointer ${isComparing ? 'bg-surface-container-low text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
              title={t("studio.preview.compareRaw") || "Compare Raw"}
              aria-label={t("studio.preview.compareRaw") || "Compare Raw"}
              aria-pressed={isComparing}
            >
              <Columns2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.preview.toolbarCompare", {}, "Compare")}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="h-7 px-2.5 rounded-md flex items-center justify-center gap-1 text-[11px] font-semibold text-on-surface-variant hover:text-on-surface transition-all duration-150 cursor-pointer"
              title={t("studio.preview.share") || "Share"}
              aria-label={t("studio.preview.share") || "Share"}
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.preview.toolbarShare", {}, "Share")}</span>
            </button>
          </div>
        </div>

        {/* Metadata Specs — Clean inline monospace readout */}
        <div className="pt-2.5 border-t border-outline-variant/60 flex items-center justify-center gap-2 flex-wrap font-mono text-[11.5px] text-on-surface-variant">
          <span>{targetResolution}</span>
          <span aria-hidden="true">·</span>
          <span>
            {t("studio.preview.levelLabel", { level: nativeEstimate.effectiveEC }, `Level ${nativeEstimate.effectiveEC}`)} · V{nativeEstimate.version}
          </span>
          {printSizeCm && (
            <>
              <span aria-hidden="true">·</span>
              <span title={t("studio.preview.printSizeTooltip") || "Approximate print size at 300 DPI"}>
                ~{printSizeCm}cm {t("studio.preview.print") || "print"}
              </span>
            </>
          )}
        </div>

        {/* Quick Instant Download Button */}
        <div className="pt-0.5 w-full">
          <button
            onClick={handleDownloadCustom}
            disabled={isDownloading || isLoading || isFetching}
            className="w-full py-2.5 px-5 rounded-lg bg-brand hover:bg-brand-hover active:scale-[0.98] text-on-brand font-semibold text-sm shadow-xs transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none group cursor-pointer"
          >
            {isDownloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>{t("studio.buttons.generating") || "Generating..."}</span>
              </>
            ) : (
              <>
                <Download className="w-[17px] h-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{t("studio.buttons.quickDownload") || "Download QR Code"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
