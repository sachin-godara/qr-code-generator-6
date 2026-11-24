import { canvasToBlob } from '@/engines/clientQR/canvasFactory';
import { exportHighResQR } from '@/services/qrExportService';
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useToast } from "@/hooks/useToast";
import { resolveLogoPayload, API_BASE } from "@/services/qrApi";
import { renderQRFromSettings } from "@/engines/clientQR";

export function useDownloadHandlers() {
  const { settings, batchCsvRows, batchDataColumn, batchFilenameColumn } = useQRStore();
  const { 
    batchFormat, batchSize, downloadFormat, downloadSize, noStretching, customFilename,
    setIsDownloading, setDownloadSuccess, setIsCopying, setCopySuccess, setIsBatchGenerating 
  } = useDownloadStore();
  const { setToast } = useToast();

  const hasComplexStyling = (
    settings.frame_style !== "none" ||
    settings.text_style !== "none" ||
    settings.dots_style !== "square" ||
    settings.eye_frame_style !== "square" ||
    settings.eyeball_style !== "square" ||
    settings.gradient_type !== "Solid Color" ||
    (settings.preset_logo && settings.preset_logo !== "None") ||
    Boolean(settings.logo_image) ||
    settings.effect_shadow !== "none" ||
    (settings.canvas_border_width || 0) > 0
  );

  const getEffectiveFilename = (ext: string) => {
    const base = customFilename.trim() || `GenerateCustomQR-${settings.contentType}`;
    return base.endsWith(`.${ext.toLowerCase()}`) ? base : `${base}.${ext.toLowerCase()}`;
  };

  const handleDownloadCustom = async () => {
    let progressTimer: any = null;
    try {
      setIsDownloading(true);
      const resLabel = downloadSize >= 8192 ? "8K (8192px)" : downloadSize >= 4096 ? "4K (4096px)" : downloadSize >= 2048 ? "2K (2048px)" : `${downloadSize}px`;
      
      if (downloadSize >= 2048) {
        setToast({
          message: `Preparing ${resLabel} output canvas (20%)...`,
          icon: "hourglass_top",
          persistent: true
        });

        let currentProgress = 20;
        progressTimer = setInterval(() => {
          currentProgress += 15;
          if (currentProgress < 85) {
            const stageMsg = currentProgress < 45
              ? `Building ${resLabel} module matrix (${currentProgress}%)...`
              : currentProgress < 70
              ? `Applying eye styling & custom frames (${currentProgress}%)...`
              : `Rendering high-res canvas effects (${currentProgress}%)...`;
            setToast({
              message: stageMsg,
              icon: "hourglass_top",
              persistent: true
            });
          } else {
            clearInterval(progressTimer);
          }
        }, 350);
      }

      const payloadBase = await resolveLogoPayload(settings);
      const payload = { 
        ...payloadBase, 
        box_size: 10, 
        target_size: downloadSize, 
        no_stretching: noStretching 
      };

      // Fast Non-Blocking Web Worker Client PNG Download (up to 8K / 8192px)
      if (downloadFormat === "PNG" && downloadSize <= 8192) {
        try {
          const blob = await exportHighResQR(settings, {
            targetSize: downloadSize,
            onProgress: (percent, stage) => {
              setToast({
                message: `${resLabel}: ${stage} (${percent}%)`,
                icon: "hourglass_top",
                persistent: true,
              });
            },
          });

          if (blob) {
            if (progressTimer) clearInterval(progressTimer);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = getEffectiveFilename("png");
            a.click();
            URL.revokeObjectURL(url);
            setDownloadSuccess(true);
            setToast({ message: `Downloaded ${resLabel} as PNG`, icon: "download_done", duration: 5000 });
            setTimeout(() => setDownloadSuccess(false), 3000);
            return;
          }
        } catch (clientErr) {
          console.warn("[Download] Worker PNG generation failed, falling back to Python server:", clientErr);
        }
      }

      let endpoint = `${API_BASE}/api/generator/generate`;
      let ext = "png";
      if (downloadFormat === "SVG") {
        endpoint = `${API_BASE}/api/generator/generate/svg`;
        ext = "svg";
      } else if (downloadFormat === "PDF") {
        endpoint = `${API_BASE}/api/generator/generate/pdf`;
        ext = "pdf";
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
          message: `Finalizing ${resLabel} file stream (95%)...`,
          icon: "hourglass_bottom",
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
      setToast({ message: `Downloaded ${resLabel} as ${ext.toUpperCase()}`, icon: "download_done", duration: 5000 });
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (e) {
      console.error(e);
      setToast({ message: "Download Failed", icon: "error" });
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      setIsDownloading(false);
    }

  };

  const handleCopyToClipboard = async () => {
    try {
      setIsCopying(true);

      // Fast Client-Side Clipboard Copy
      try {
        const res = await renderQRFromSettings(settings, { targetSize: 1024 });
        const blob = await canvasToBlob(res.canvas, "image/png");
        if (blob) {
          await navigator.clipboard.write([
            new ClipboardItem({ [blob.type]: blob })
          ]);
          setCopySuccess(true);
          setToast({ message: "Copied to Clipboard!", icon: "content_copy" });
          setTimeout(() => setCopySuccess(false), 2500);
          return;
        }
      } catch (clientCopyErr) {
        console.warn("[Clipboard] Client copy failed, trying server fallback:", clientCopyErr);
      }

      const payloadBase = await resolveLogoPayload(settings);
      const payload = { 
        ...payloadBase, 
        box_size: 10, 
        target_size: downloadSize, 
        no_stretching: noStretching 
      };
      const response = await fetch(`${API_BASE}/api/generator/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Failed to generate PNG for clipboard");
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      setCopySuccess(true);
      setToast({ message: "Copied to Clipboard!", icon: "content_copy" });
      setTimeout(() => setCopySuccess(false), 2500);
    } catch (e) {
      console.error("Clipboard copy failed:", e);
      setToast({ message: "Failed to Copy", icon: "error" });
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
        settings: payloadSettings,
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
    } catch (err) {

      console.error(err);
      alert("Error generating batch ZIP. Please check console for details.");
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
