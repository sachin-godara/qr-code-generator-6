import { canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { exportHighResQR, exportAnimatedGIF } from '@/services/qrExportService';
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useToast } from "@/hooks/useToast";
import { resolveLogoPayload, API_BASE } from "@/services/qrApi";
import { renderQRFromSettings } from "@/engines/clientQR";
import { useTranslation } from "@/i18n/useTranslation";
import { yieldToMain } from "@/utils/yieldToMain";

export function useDownloadHandlers() {
  const { settings, batchCsvRows, batchDataColumn, batchFilenameColumn } = useQRStore();
  const {
    batchFormat, batchSize, downloadFormat, downloadSize, noStretching, customFilename,
    setIsDownloading, setDownloadSuccess, setIsCopying, setCopySuccess, setIsBatchGenerating
  } = useDownloadStore();
  const { setToast } = useToast();
  const { t } = useTranslation();

  const VECTOR_SIL_DOTS = new Set([
    "square", "gapped", "circle", "rounded", "diamond", "hexagon", "octagon",
    "squircle", "plus", "rounded_plus", "vertical_bars", "horizontal_bars",
    "star", "heart", "sheared", "minimal_dots",
  ]);
  const VECTOR_SIL_EYES = new Set([
    "square", "rounded", "octagon", "circle", "squircle", "diamond", "hexagon",
    "corner_brackets", "double_ring", "dotted_circle", "leaf", "leaf_opposite",
    "shield", "shield_opposite", "droplet", "droplet_tl", "droplet_tr",
    "droplet_bl", "droplet_br", "left_rounded", "right_rounded", "solid_square_circle_cut",
  ]);
  const VECTOR_SIL_BALLS = new Set([
    "square", "rounded", "circle", "diamond", "hexagon", "octagon", "squircle",
    "notched_ring", "target_bullseye", "corner_brackets", "plus", "rhombus", "heart",
    "leaf", "leaf_opposite", "shield", "shield_opposite", "droplet", "droplet_tl",
    "droplet_tr", "droplet_bl", "droplet_br", "left_rounded", "right_rounded",
  ]);

  const hasSilhouette = Boolean(settings.silhouette_style) && settings.silhouette_style !== "none";
  const isPureVectorSilhouette =
    hasSilhouette &&
    (!settings.halftone_mode || settings.halftone_mode === "none") &&
    (!settings.halftone_preset || settings.halftone_preset === "none") &&
    settings.frame_style === "none" &&
    settings.text_style === "none" &&
    (!settings.preset_logo || settings.preset_logo === "None") &&
    !settings.logo_image &&
    !settings.bg_image &&
    !settings.effect_risograph &&
    settings.effect_shadow === "none" &&
    (settings.canvas_border_width || 0) === 0 &&
    VECTOR_SIL_DOTS.has(settings.dots_style || "square") &&
    VECTOR_SIL_EYES.has(settings.eye_frame_style || "square") &&
    VECTOR_SIL_BALLS.has(settings.eyeball_style || "square");

  const hasComplexStyling =
    !isPureVectorSilhouette &&
    (hasSilhouette ||
      settings.frame_style !== "none" ||
      settings.text_style !== "none" ||
      settings.dots_style !== "square" ||
      settings.eye_frame_style !== "square" ||
      settings.eyeball_style !== "square" ||
      settings.gradient_type !== "Solid Color" ||
      (settings.preset_logo && settings.preset_logo !== "None") ||
      Boolean(settings.logo_image) ||
      Boolean(settings.bg_image) ||
      (Boolean(settings.halftone_mode) && settings.halftone_mode !== "none") ||
      (Boolean(settings.halftone_preset) && settings.halftone_preset !== "none") ||
      Boolean(settings.invert_colors) ||
      Boolean(settings.effect_risograph) ||
      (Boolean(settings.animation_style) && settings.animation_style !== "none") ||
      settings.effect_shadow !== "none" ||
      (settings.canvas_border_width || 0) > 0);

  const getEffectiveFilename = (ext: string) => {
    const raw = customFilename.trim() || `GenerateCustomQR-${settings.contentType}`;
    const sanitized = raw.replace(/[/\\?%*:|"<>]/g, '_').trim() || `GenerateCustomQR-${settings.contentType}`;
    return sanitized.endsWith(`.${ext.toLowerCase()}`) ? sanitized : `${sanitized}.${ext.toLowerCase()}`;
  };

  const handleDownloadCustom = async () => {
    let progressTimer: any = null;
    try {
      setIsDownloading(true);
      await yieldToMain();
      const resLabel = downloadSize === 0 ? "Native" : downloadSize >= 8192 ? "8K (8192px)" : downloadSize >= 4096 ? "4K (4096px)" : downloadSize >= 2048 ? "2K (2048px)" : `${downloadSize}px`;

      // Animated GIF Export via Worker (Pure-TS GIF89a) with server fallback
      if (downloadFormat === "GIF") {
        const gifSize = Math.min(1024, Math.max(320, downloadSize || 560));
        const gifSettings = {
          ...settings,
          animation_style:
            settings.animation_style && settings.animation_style !== "none"
              ? settings.animation_style
              : ("liquid_shimmer" as const),
        };
        try {
          const blob = await exportAnimatedGIF(gifSettings, {
            targetSize: gifSize,
            noStretching,
            onProgress: (percent, stage) => {
              setToast({
                message: t("studio.download.gifProgress", { size: gifSize, stage, percent }, `GIF (${gifSize}px): ${stage} (${percent}%)`),
                icon: "gif",
                persistent: true,
              });
            },
          });

          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = getEffectiveFilename("gif");
            a.click();
            URL.revokeObjectURL(url);
            setDownloadSuccess(true);
            setToast({ message: t("studio.download.gifDownloaded", { size: gifSize }, `Downloaded ${gifSize}px as GIF`), icon: "done", duration: 5000 });
            setTimeout(() => setDownloadSuccess(false), 3000);
            return;
          }
        } catch (gifErr) {
          console.warn('[Download] Client GIF encoding failed, falling back to server:', gifErr);
        }
      }

      // Fast Non-Blocking Web Worker Client PNG Download (up to 8K / 8192px)
      if (downloadFormat === "PNG" && downloadSize <= 8192) {
        try {
          const blob = await exportHighResQR(settings, {
            targetSize: downloadSize,
            noStretching,
            onProgress: (percent, stage) => {
              setToast({
                message: t("studio.download.resProgress", { res: resLabel, stage, percent }, `${resLabel}: ${stage} (${percent}%)`),
                icon: "loading",
                persistent: true,
              });
            },
          });

          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = getEffectiveFilename("png");
            a.click();
            URL.revokeObjectURL(url);
            setDownloadSuccess(true);
            setToast({ message: t("studio.download.downloadedAs", { res: resLabel, format: "PNG" }, `Downloaded ${resLabel} as PNG`), icon: "done", duration: 5000 });
            setTimeout(() => setDownloadSuccess(false), 3000);
            return;
          }
        } catch (clientErr) {
          console.warn('[Download] Worker PNG generation failed, trying main-thread render:', clientErr);
          try {
            const res = await renderQRFromSettings(settings, { targetSize: downloadSize > 0 ? downloadSize : undefined, noStretching });
            const blob = await canvasToBlob(res.canvas, 'image/png');
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = getEffectiveFilename('png');
            a.click();
            URL.revokeObjectURL(url);
            setDownloadSuccess(true);
            setToast({ message: t('studio.download.success') || 'Downloaded!', icon: 'done', duration: 5000 });
            setTimeout(() => setDownloadSuccess(false), 3000);
            return;
          } catch (mainThreadErr) {
            console.warn('[Download] Main-thread render also failed, falling back to server:', mainThreadErr);
          }
        }
      }

      // For server fallbacks and non-PNG exports (SVG, PDF) at high resolutions, show progressive feedback
      if (downloadSize >= 2048) {
        setToast({
          message: t("studio.download.serverRequesting", { res: resLabel }, `Requesting ${resLabel} from server (20%)...`),
          icon: "loading",
          persistent: true
        });

        let currentProgress = 20;
        progressTimer = setInterval(() => {
          currentProgress += 15;
          if (currentProgress < 85) {
            setToast({
              message: t("studio.download.serverGenerating", { res: resLabel, format: downloadFormat, percent: currentProgress }, `Generating ${resLabel} ${downloadFormat} on server (${currentProgress}%)...`),
              icon: "loading",
              persistent: true
            });
          } else {
            clearInterval(progressTimer);
          }
        }, 350);
      }

      let endpoint = `${API_BASE}/api/generator/generate`;
      let ext = "png";
      const payloadBase = await resolveLogoPayload(settings);
      const payload = {
        ...payloadBase,
        box_size: settings.box_size ?? 10,
        target_size: downloadSize > 0 ? downloadSize : null,
        no_stretching: noStretching
      };
      if (downloadFormat === "SVG") {
        endpoint = `${API_BASE}/api/generator/generate/svg`;
        ext = "svg";
      } else if (downloadFormat === "PDF") {
        endpoint = `${API_BASE}/api/generator/generate/pdf`;
        ext = "pdf";
      } else if (downloadFormat === "GIF") {
        endpoint = `${API_BASE}/api/generator/generate/gif`;
        ext = "gif";
        payload.target_size = Math.min(1024, Math.max(320, downloadSize || 560));
        if (!payload.animation_style || payload.animation_style === "none") {
          payload.animation_style = "liquid_shimmer";
        }
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`Failed to generate ${downloadFormat}`);

      if (progressTimer) clearInterval(progressTimer);
      if (downloadSize >= 2048) {
        setToast({
          message: t("studio.download.serverFinalizing", { res: resLabel }, `Finalizing ${resLabel} file stream (95%)...`),
          icon: "loading",
          persistent: true
        });
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = getEffectiveFilename(ext);
      a.click();
      URL.revokeObjectURL(url);
      setDownloadSuccess(true);
      setToast({ message: t("studio.download.downloadedAs", { res: resLabel, format: ext.toUpperCase() }, `Downloaded ${resLabel} as ${ext.toUpperCase()}`), icon: "done", duration: 5000 });
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (e) {
      console.error(e);
      if (downloadFormat === 'PDF') {
        setToast({ message: t('studio.download.pdfRequiresServer') || 'PDF export requires a server connection. Try PNG or SVG instead.', icon: 'error' });
      } else {
        setToast({ message: t('studio.download.failed') || 'Download Failed', icon: 'error' });
      }
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      setIsDownloading(false);
    }

  };

  const handleCopyToClipboard = async () => {
    try {
      setIsCopying(true);
      await yieldToMain();

      // Support Safari strict gesture window by passing a Promise directly to ClipboardItem
      const blobPromise = (async () => {
        try {
          const res = await renderQRFromSettings(settings, downloadSize === 0 ? {} : { targetSize: 1024 });
          const b = await canvasToBlob(res.canvas, "image/png");
          if (b) return b;
        } catch (clientErr) {
          console.warn("[Clipboard] Client render failed, attempting server fallback:", clientErr);
        }

        const payloadBase = await resolveLogoPayload(settings);
        const payload = {
          ...payloadBase,
          box_size: settings.box_size ?? 10,
          target_size: downloadSize > 0 ? downloadSize : null,
          no_stretching: noStretching
        };
        const response = await fetch(`${API_BASE}/api/generator/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error("Failed to generate PNG for clipboard");
        return await response.blob();
      })();

      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': blobPromise
        })
      ]);

      setCopySuccess(true);
      setToast({ message: t("studio.download.clipboardCopied", {}, "Copied to Clipboard!"), icon: "copy" });
      setTimeout(() => setCopySuccess(false), 2500);
    } catch (e) {
      console.error("Clipboard copy failed:", e);
      setToast({ message: t("studio.download.clipboardFailed", {}, "Failed to Copy"), icon: "error" });
    } finally {
      setIsCopying(false);
    }
  };

  const handleBatchDownload = async () => {
    if (!batchDataColumn || batchCsvRows.length === 0) return;
    setIsBatchGenerating(true);
    try {
      const payloadSettings = await resolveLogoPayload(settings);

      const items = batchCsvRows.map(row => ({
        data: row[batchDataColumn],
        filename: batchFilenameColumn ? row[batchFilenameColumn] : undefined
      }));

      const payload = {
        items: items.slice(0, 500),
        settings: {
          ...payloadSettings,
          no_stretching: noStretching
        },
        format: batchFormat.toLowerCase(),
        target_size: parseInt(batchSize)
      };

      const response = await fetch(`${API_BASE}/api/generator/generate/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error("Batch generation failed: " + errorText);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "batch_qrcodes.zip";
      a.click();
      URL.revokeObjectURL(url);
      setToast({ message: t("studio.forms.batch.zipSuccess", {}, "Batch ZIP downloaded successfully"), icon: "done", duration: 4000 });
    } catch (err: any) {
      console.error(err);
      setToast({ message: err?.message || t("studio.forms.batch.zipError", {}, "Error generating batch ZIP"), icon: "error" });
    } finally {
      setIsBatchGenerating(false);
    }
  };

  return {
    handleDownloadCustom,
    handleCopyToClipboard,
    handleBatchDownload,
    hasComplexStyling,
  };
}
