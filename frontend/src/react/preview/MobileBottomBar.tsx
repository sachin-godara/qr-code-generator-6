import { useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Maximize2, Pause, Play, Redo2, RotateCcw, SlidersHorizontal, Undo2, WifiOff } from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useDownloadHandlers } from "@/hooks/useDownloadHandlers";
import { useTranslation } from "@/i18n/useTranslation";
import { TabContentIcon, TabDesignIcon, TabDownloadIcon, TabLogoIcon } from "../components/StudioIcons";
import { QRPreviewDisplay } from "./QRPreviewDisplay";

interface MobileBottomBarProps {
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  imageUrl?: string;
  handleFullscreen: () => void;
  mobileMainTab: 'content' | 'design' | 'logo' | 'more' | 'download';
  setMobileMainTab: (tab: 'content' | 'design' | 'logo' | 'more' | 'download') => void;
  showMiniPreview: boolean;
  isClientRendered?: boolean;
}

export function MobileBottomBar({
  isLoading,
  isFetching,
  isError,
  imageUrl,
  handleFullscreen,
  mobileMainTab,
  setMobileMainTab,
  showMiniPreview,
  isClientRendered
}: MobileBottomBarProps) {
  const { t } = useTranslation();
  const { settings, undo, redo, resetSettings, history, historyIndex } = useQRStore();
  const { downloadFormat, isDownloading, downloadSuccess } = useDownloadStore();
  const { handleDownloadCustom } = useDownloadHandlers();
  const [previewExpanded, setPreviewExpanded] = useState(true);
  const [isAnimPaused, setIsAnimPaused] = useState(false);
  const isAnimated = Boolean(settings.animation_style && settings.animation_style !== "none");

  return (
    <>
      {/* ── STICKY TOP PREVIEW AREA (Collapsible) ── */}
      <div className="lg:hidden w-full max-w-[100vw] z-40 sticky top-14 sm:top-16 bg-surface-container-lowest border-b border-outline-variant transition-colors">
        
        {previewExpanded ? (
          /* ── EXPANDED: Large preview with controls ── */
          <div className="px-4 py-3">
            <div className="flex items-center justify-between gap-3 max-w-sm mx-auto">
              {/* Left side: History Controls */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={undo}
                  disabled={historyIndex <= 0}
                  className="w-9 h-9 rounded-md bg-surface-container-lowest hover:bg-surface-container-low active:bg-surface-container border border-outline-variant flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  aria-label={t("studio.buttons.undo") || "Undo"}
                  title={t("studio.buttons.undo") || "Undo"}
                >
                  <Undo2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  onClick={resetSettings}
                  className="w-9 h-9 rounded-md bg-surface-container-lowest hover:bg-surface-container-low active:bg-surface-container text-on-surface border border-outline-variant flex items-center justify-center transition-colors"
                  aria-label={t("studio.buttons.reset") || "Reset"}
                  title={t("studio.buttons.reset") || "Reset"}
                >
                  <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              {/* Center: Large Preview */}
              <button
                type="button"
                className="relative w-32 h-32 shrink-0 bg-white rounded-lg border border-outline-variant p-1.5 flex items-center justify-center group cursor-pointer active:bg-surface-container-low transition-colors"
                onClick={handleFullscreen}
                aria-label={t("studio.preview.fullscreen") || "Fullscreen"}
              >
                {(isLoading || isFetching) && !isError && !isClientRendered && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/75 z-10 rounded-lg">
                    <Loader2 className="animate-spin text-primary w-6 h-6" />
                  </div>
                )}
                {isError && (
                  <div className="absolute inset-0 flex items-center justify-center bg-error text-white z-10 rounded-lg">
                    <WifiOff className="w-6 h-6 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                )}
                <QRPreviewDisplay
                  imageUrl={imageUrl}
                  alt="QR Preview"
                  width={128}
                  height={128}
                  isPaused={isAnimPaused}
                  fetchPriority="high"
                  className={`w-full h-full object-contain ${isError ? 'opacity-40 grayscale' : ''}`}
                />
                <div className="absolute inset-0 bg-black/10 opacity-0 group-active:opacity-100 transition-opacity flex items-center justify-center pointer-events-none z-20 rounded-lg">
                  <Maximize2 className="w-6 h-6 text-black drop-shadow-sm shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </div>
              </button>

              {/* Right side: Redo & Expand */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={redo}
                  disabled={historyIndex >= history.length - 1}
                  className="w-9 h-9 rounded-md bg-surface-container-lowest hover:bg-surface-container-low active:bg-surface-container border border-outline-variant flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  aria-label={t("studio.buttons.redo") || "Redo"}
                  title={t("studio.buttons.redo") || "Redo"}
                >
                  <Redo2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  onClick={handleFullscreen}
                  className="w-9 h-9 rounded-md bg-surface-container-lowest text-on-surface hover:bg-surface-container-low active:bg-surface-container border border-outline-variant flex items-center justify-center transition-colors"
                  aria-label={t("studio.preview.fullscreen") || "Fullscreen"}
                  title={t("studio.preview.fullscreen") || "Fullscreen"}
                >
                  <Maximize2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>
            {/* Collapse & Live GIF controls */}
            <div className="mt-2 flex items-center justify-center gap-3">
              {isAnimated && (
                <button
                  type="button"
                  onClick={() => setIsAnimPaused((p) => !p)}
                  className="px-2.5 py-0.5 rounded-full bg-surface-container hover:bg-surface-container-high active:bg-surface-container-high border border-outline-variant text-on-surface text-[10px] font-bold flex items-center gap-1 tracking-wider uppercase transition-colors"
                  aria-label={isAnimPaused ? (t("studio.animation.resume", {}, "Resume Motion")) : (t("studio.animation.pause", {}, "Pause Motion"))}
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
              <button
                type="button"
                onClick={() => setPreviewExpanded(false)}
                className="flex items-center gap-1 text-[10px] font-bold text-on-surface-variant/70 hover:text-on-surface-variant transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                {t("studio.preview.hidePreview") || "Hide preview"}
              </button>
            </div>
          </div>
        ) : (
          /* ── COLLAPSED: Thin bar with mini QR ── */
          <button
            onClick={() => setPreviewExpanded(true)}
            className="w-full flex items-center justify-center gap-3 px-4 py-2 active:bg-surface-container-low transition-colors"
          >
            <div className="w-10 h-10 shrink-0 bg-white rounded-lg border border-outline-variant/60 p-0.5 flex items-center justify-center shadow-sm overflow-hidden relative">
              {(isLoading || isFetching) && !isError && !isClientRendered && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/60 z-10">
                  <Loader2 className="animate-spin text-primary w-4 h-4" />
                </div>
              )}
              <QRPreviewDisplay
                imageUrl={imageUrl}
                alt="QR"
                width={40}
                height={40}
                isPaused={isAnimPaused}
                className={`w-full h-full object-contain ${isError ? 'opacity-40 grayscale' : ''}`}
              />
            </div>
            <span className="text-xs font-bold text-on-surface-variant">{t("studio.preview.showPreview") || "Tap to show preview"}</span>
            <ChevronDown className="w-4 h-4 text-on-surface-variant/60 shrink-0" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* ── FIXED BOTTOM NAVIGATION BAR ── */}
      <div 
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-container-lowest border-t border-outline-variant shadow-[0_-4px_20px_rgba(0,0,0,0.05)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-center justify-around h-16 sm:h-18 max-w-md mx-auto">
          
          <button
            onClick={() => setMobileMainTab('content')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 active:bg-surface-container transition-colors ${
              mobileMainTab === 'content' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <div className="relative px-3 py-1 rounded-md flex items-center justify-center">
              {mobileMainTab === 'content' && (
                <div className="absolute inset-0 bg-surface-container-low rounded-md transition-colors duration-150" />
              )}
              <TabContentIcon active={mobileMainTab === 'content'} className={`relative z-10 w-[19px] h-[19px] shrink-0 ${mobileMainTab === 'content' ? 'text-primary' : ''}`} />
            </div>
            <span className="text-[10px] font-bold">{t("studio.mobileTabs.content")}</span>
          </button>

          <button
            onClick={() => setMobileMainTab('design')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 active:bg-surface-container transition-colors ${
              mobileMainTab === 'design' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <div className="relative px-3 py-1 rounded-md flex items-center justify-center">
              {mobileMainTab === 'design' && (
                <div className="absolute inset-0 bg-surface-container-low rounded-md transition-colors duration-150" />
              )}
              <TabDesignIcon active={mobileMainTab === 'design'} className={`relative z-10 w-[19px] h-[19px] shrink-0 ${mobileMainTab === 'design' ? 'text-primary' : ''}`} />
            </div>
            <span className="text-[10px] font-bold">{t("studio.mobileTabs.design")}</span>
          </button>

          <button
            onClick={() => setMobileMainTab('logo')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 active:bg-surface-container transition-colors ${
              mobileMainTab === 'logo' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <div className="relative px-3 py-1 rounded-md flex items-center justify-center">
              {mobileMainTab === 'logo' && (
                <div className="absolute inset-0 bg-surface-container-low rounded-md transition-colors duration-150" />
              )}
              <TabLogoIcon active={mobileMainTab === 'logo'} className={`relative z-10 w-[19px] h-[19px] shrink-0 ${mobileMainTab === 'logo' ? 'text-primary' : ''}`} />
            </div>
            <span className="text-[10px] font-bold">{t("studio.mobileTabs.logo")}</span>
          </button>

          <button
            onClick={() => setMobileMainTab('more')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 active:bg-surface-container transition-colors ${
              mobileMainTab === 'more' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <div className="relative px-3 py-1 rounded-md flex items-center justify-center">
              {mobileMainTab === 'more' && (
                <div className="absolute inset-0 bg-surface-container-low rounded-md transition-colors duration-150" />
              )}
              <SlidersHorizontal className={`relative z-10 w-[18px] h-[18px] shrink-0 ${mobileMainTab === 'more' ? 'text-primary' : ''}`} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <span className="text-[10px] font-bold">{t("studio.mobileTabs.more")}</span>
          </button>

          <button
            onClick={() => setMobileMainTab('download')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 active:bg-surface-container transition-colors ${
              mobileMainTab === 'download' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
             <div className="relative px-3 py-1 rounded-md flex items-center justify-center">
              {mobileMainTab === 'download' && (
                <div className="absolute inset-0 bg-surface-container-low rounded-md transition-colors duration-150" />
              )}
              <TabDownloadIcon active={mobileMainTab === 'download'} className={`relative z-10 w-[19px] h-[19px] shrink-0 ${mobileMainTab === 'download' ? 'text-primary' : ''}`} />
            </div>
            <span className="text-[10px] font-bold">{t("studio.mobileTabs.download")}</span>
          </button>

        </div>
      </div>

    </>
  );
}
