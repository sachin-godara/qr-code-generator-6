import { useEffect, useId, useRef } from "react";
import { Columns2, Loader2, Minus, Plus, WifiOff, X } from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useTranslation } from "@/i18n/useTranslation";
import { QRPreviewDisplay } from "./QRPreviewDisplay";

interface FullscreenLightboxProps {
  isFullscreen: boolean;
  setIsFullscreen: (isFullscreen: boolean) => void;
  previewBg: "white" | "light" | "dark" | "transparent";
  setPreviewBg: (bg: "white" | "light" | "dark" | "transparent") => void;
  zoomLevel: number;
  setZoomLevel: (zoom: number | ((prev: number) => number)) => void;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  imageUrl?: string;
  isComparing: boolean;
  setIsComparing: (comparing: boolean) => void;
  touchDistance: number | null;
  setTouchDistance: (dist: number | null) => void;
  initialZoom: number;
  setInitialZoom: (zoom: number) => void;
  lastTap: number;
  setLastTap: (time: number) => void;
  isClientRendered?: boolean;
}

export function FullscreenLightbox({
  isFullscreen,
  setIsFullscreen,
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
  touchDistance,
  setTouchDistance,
  initialZoom,
  setInitialZoom,
  lastTap,
  setLastTap,
  isClientRendered
}: FullscreenLightboxProps) {
  const { t } = useTranslation();
  const { settings } = useQRStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isFullscreen) {
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) {
          dialog.showModal();
        }
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [isFullscreen]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any"> (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        if (typeof dialog.close === "function") {
          dialog.close();
        } else {
          setIsFullscreen(false);
        }
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [isFullscreen, setIsFullscreen]);

  if (!isFullscreen) return null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={() => setIsFullscreen(false)}
      className="lightbox-dialog bg-transparent border-0 p-0 m-auto max-w-[92vw] max-h-[92vh] overflow-visible"
    >
      <h1 id={titleId} className="sr-only">
        {t("studio.preview.fullscreen") || "Expanded QR Preview"}
      </h1>
      <div className="flex flex-col items-center justify-center p-2 sm:p-4">
        <div
          className={`relative rounded-lg p-8 sm:p-12 max-w-[90vw] max-h-[80vh] flex items-center justify-center shadow-[0_16px_48px_rgba(0,0,0,0.22)] border border-outline-variant overflow-hidden touch-none transition-colors duration-200 ${previewBg === 'dark' ? 'bg-[#18181b]' : previewBg === 'transparent' ? 'bg-[#f3f4f6]' : previewBg === 'white' ? 'bg-[#f4f4f5]' : 'bg-[#f9fafb]'}`}
          style={previewBg === 'transparent' ? {
            backgroundImage: "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
            backgroundSize: "16px 16px",
            backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
          } : previewBg === 'light' ? {
            backgroundImage: "linear-gradient(45deg, #f3f4f6 25%, transparent 25%), linear-gradient(-45deg, #f3f4f6 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f3f4f6 75%), linear-gradient(-45deg, transparent 75%, #f3f4f6 75%)",
            backgroundSize: "16px 16px",
            backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
          } : {}}
          onWheel={(e) => {
            const delta = e.deltaY * -0.003;
            setZoomLevel(prev => Math.min(5, Math.max(0.5, prev + delta)));
          }}
          onDoubleClick={() => setZoomLevel(1)}
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const dist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
              );
              setTouchDistance(dist);
              setInitialZoom(zoomLevel);
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && touchDistance !== null) {
              const currentDist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
              );
              const scale = currentDist / touchDistance;
              setZoomLevel(Math.min(5, Math.max(0.5, initialZoom * scale)));
            }
          }}
          onTouchEnd={(e) => {
            setTouchDistance(null);
            if (e.changedTouches.length === 1) {
              const now = Date.now();
              if (now - lastTap < 300) {
                setZoomLevel(1);
              }
              setLastTap(now);
            }
          }}
        >
          {/* Background Tester Toggle in Fullscreen */}
          <div className={`absolute top-4 left-4 z-50 flex rounded-full p-1 border gap-0.5 ${previewBg === 'dark' ? 'bg-[#27272a] border-white/15' : 'bg-surface-container-lowest border-outline-variant'}`}>
            <button type="button" onClick={() => setPreviewBg("white")} className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${previewBg === "white" ? "bg-white shadow-sm ring-1 ring-outline-variant/30" : "hover:bg-black/5 dark:hover:bg-white/10"}`} title={t("studio.preview.solidLight") || "Solid Light Background"} aria-label={t("studio.preview.solidLight") || "Solid Light Background"} aria-pressed={previewBg === "white"}>
              <span className="w-5 h-5 rounded-full bg-[#f4f4f5] border border-outline-variant/60 shadow-inner pointer-events-none"></span>
            </button>
            <button type="button" onClick={() => setPreviewBg("light")} className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${previewBg === "light" ? "bg-white shadow-sm ring-1 ring-outline-variant/30" : "hover:bg-black/5 dark:hover:bg-white/10"}`} title={t("studio.preview.light") || "Light Background"} aria-label={t("studio.preview.light") || "Light Background"} aria-pressed={previewBg === "light"}>
              <span className="w-5 h-5 rounded-full bg-[#f9fafb] border border-outline-variant/60 shadow-inner pointer-events-none"></span>
            </button>
            <button type="button" onClick={() => setPreviewBg("dark")} className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${previewBg === "dark" ? "bg-[#3f3f46] shadow-sm ring-1 ring-black/50" : "hover:bg-black/5 dark:hover:bg-white/10"}`} title={t("studio.preview.dark") || "Dark Background"} aria-label={t("studio.preview.dark") || "Dark Background"} aria-pressed={previewBg === "dark"}>
              <span className="w-5 h-5 rounded-full bg-[#18181b] border border-black shadow-inner pointer-events-none"></span>
            </button>
            <button type="button" onClick={() => setPreviewBg("transparent")} className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${previewBg === "transparent" ? "bg-white shadow-sm ring-1 ring-outline-variant/30" : "hover:bg-black/5 dark:hover:bg-white/10"}`} title={t("studio.preview.transparent") || "Transparent Background"} aria-label={t("studio.preview.transparent") || "Transparent Background"} aria-pressed={previewBg === "transparent"}>
              <span className="w-5 h-5 rounded-full border border-outline-variant/60 shadow-inner pointer-events-none" style={{ backgroundImage: "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)", backgroundSize: "8px 8px", backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px" }}></span>
            </button>
          </div>

          <button type="button" autoFocus onClick={() => setIsFullscreen(false)} className="absolute top-4 right-4 z-50 w-12 h-12 sm:w-10 sm:h-10 bg-surface hover:bg-surface-container-high active:bg-surface-container-high rounded-full flex items-center justify-center text-on-surface transition-colors shadow-sm" title={t("studio.preview.close") || "Close"} aria-label={t("studio.preview.close") || "Close"}>
            <X className="w-5 h-5 pointer-events-none shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <div style={{ transform: `scale(${zoomLevel})` }} className="relative">
            <QRPreviewDisplay
              imageUrl={imageUrl}
              alt="Expanded QR Preview"
              className={`w-64 sm:w-80 md:w-[420px] max-h-[65vh] aspect-square object-contain ${isComparing ? 'grayscale contrast-125 opacity-90' : ''} ${isError ? 'opacity-40 grayscale' : ''}`}
              style={settings.bg_transparent ? {
                backgroundImage: "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
                backgroundSize: "16px 16px",
                backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
                backgroundColor: "#f3f4f6",
                borderRadius: "12px",
                boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)"
              } : {}}
            />

            {isError && (
              <div className="absolute inset-0 rounded-lg overflow-hidden flex items-center justify-center pointer-events-none">
                <div className="bg-error text-white px-6 py-4 rounded-md flex flex-col items-center shadow-lg">
                  <WifiOff className="w-9 h-9 mb-2 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span className="text-sm font-bold uppercase tracking-widest">{t("studio.preview.offline") || "Offline"}</span>
                  <span className="text-xs opacity-90 mt-1">{t("studio.preview.cannotFetch") || "Cannot fetch new preview"}</span>
                </div>
              </div>
            )}

            {((isLoading || isFetching) && !isError && !isClientRendered) && (
              <div className="absolute inset-0 rounded-lg overflow-hidden bg-white/75 flex flex-col items-center justify-center transition-opacity duration-200 delay-150">
                <Loader2 className="animate-spin text-primary w-12 h-12 relative z-10 mb-3" />
                <span className="text-sm font-semibold text-primary">{t("studio.preview.generating") || "Generating..."}</span>
              </div>
            )}
          </div>
        </div>

        {/* Floating Controls Bar in Lightbox */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 bg-surface-container-lowest p-1.5 rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.16)] border border-outline-variant z-10">
          <button type="button" onClick={() => setZoomLevel(prev => Math.max(0.5, typeof prev === 'number' ? prev - 0.25 : prev))} className="w-9 h-9 flex items-center justify-center font-bold rounded-md transition-colors hover:bg-surface-container-low text-on-surface cursor-pointer" title={t("studio.preview.zoomOut") || "Zoom Out"} aria-label={t("studio.preview.zoomOut") || "Zoom Out"}>
            <Minus className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span className="text-xs font-bold w-12 text-center text-on-surface">{Math.round(zoomLevel * 100)}%</span>
          <button type="button" onClick={() => setZoomLevel(prev => Math.min(5, typeof prev === 'number' ? prev + 0.25 : prev))} className="w-9 h-9 flex items-center justify-center font-bold rounded-md transition-colors hover:bg-surface-container-low text-on-surface cursor-pointer" title={t("studio.preview.zoomIn") || "Zoom In"} aria-label={t("studio.preview.zoomIn") || "Zoom In"}>
            <Plus className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <div className="w-[1px] h-5 bg-outline-variant mx-1"></div>
          <button type="button" onClick={() => setIsComparing(!isComparing)} className={`w-9 h-9 flex items-center justify-center font-bold rounded-md transition-colors cursor-pointer ${isComparing ? 'bg-surface-container-low text-on-surface border border-outline-variant' : 'hover:bg-surface-container-low text-on-surface-variant'}`} title={t("studio.preview.compareRaw") || "Compare Raw"} aria-label={t("studio.preview.compareRaw") || "Compare Raw"} aria-pressed={isComparing}>
            <Columns2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
