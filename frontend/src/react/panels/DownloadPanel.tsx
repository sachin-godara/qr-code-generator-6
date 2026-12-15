import { useMemo } from "react";
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Film,
  Image,
  Info,
  Loader2,
  Lock,
  Spline,
  Upload,
  UserX,
  Zap,
} from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useDownloadHandlers } from "@/hooks/useDownloadHandlers";
import { ScannabilityAlert } from "@/components/ui/ScannabilityAlert";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Switch } from "@/components/ui/Switch";
import { useTranslation } from "@/i18n/useTranslation";
import { calculateScannability } from "@/utils/scannability";
import { isLogoActive } from "@/utils/errorCorrection";
import { estimateNativeQRPixelSize } from "@/engines/clientQR";
import { isAppleMobileWebKit } from "@/engines/clientQR/canvasFactory";

interface DownloadPanelProps {
  onNavigateToContent?: () => void;
}

export function DownloadPanel({ onNavigateToContent }: DownloadPanelProps) {
  const { t } = useTranslation();
  const { settings, batchCsvRows, batchDataColumn } = useQRStore();
  const scannability = useMemo(() => calculateScannability(settings), [settings]);
  const nativeEstimate = useMemo(
    () =>
      estimateNativeQRPixelSize(
        settings.contentData || "https://example.com",
        settings.error_correction || "M",
        settings.quiet_zone ?? 4,
        settings.box_size ?? 10
      ),
    [settings.contentData, settings.error_correction, settings.quiet_zone, settings.box_size]
  );
  const { 
    batchFormat, setBatchFormat, batchSize, setBatchSize,
    downloadFormat, setDownloadFormat, downloadSize, setDownloadSize,
    noStretching, setNoStretching, customFilename, setCustomFilename,
    isDownloading, downloadSuccess, isCopying, copySuccess, isBatchGenerating, batchProgress
  } = useDownloadStore();

  const { handleDownloadCustom, handleCopyToClipboard, handleBatchDownload, vectorEligible, clientPureSvgEligible, hasComplexStyling } = useDownloadHandlers();
  // Suppress unused warning while keeping destructured API intact
  void clientPureSvgEligible;

  const isGifFormat = downloadFormat === "GIF";
  const isVectorFmt = downloadFormat === "SVG" || downloadFormat === "PDF";
  const showResolutionSelector = !isVectorFmt || !vectorEligible;
  const effectiveHybridSize = Math.max(2048, downloadSize || 2048);
  const effectiveGifSize = Math.min(1024, Math.max(320, downloadSize || 560));
  const isAnimatedSetting = Boolean(settings.animation_style && settings.animation_style !== "none");

  if (settings.contentType === "batch") {
    return (
      <div className="space-y-7">
        <div>
          <h3 className="text-base font-semibold text-on-surface">{t("studio.download.batchTitle", {}, "Batch ZIP Export")}</h3>
        </div>

        {batchCsvRows.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-outline rounded-lg bg-surface-container-lowest">
            <Upload className="w-8 h-8 text-on-surface-variant mx-auto mb-2" strokeWidth={1.5} aria-hidden="true" />
            <p className="font-semibold text-on-surface">{t("studio.download.noCsvData", {}, "No CSV Data")}</p>
            <p className="text-sm text-on-surface-variant mt-1">{t("studio.download.uploadCsvFirst", {}, "Please upload a CSV file in the Content tab first.")}</p>
            <button
              type="button"
              onClick={onNavigateToContent}
              className="mt-4 text-on-surface font-semibold text-sm border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low px-4 py-2 rounded-md transition-colors cursor-pointer"
            >
              {t("studio.download.goToContent", {}, "Go to Content")}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-outline-variant pt-6">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-on-surface">{t("studio.download.exportFormat", {}, "Export Format")}</div>
                <SegmentedControl
                  size="md"
                  value={batchFormat}
                  onChange={(fmt) => setBatchFormat(fmt as any)}
                  options={[
                    { id: "PNG", label: "PNG" },
                    { id: "SVG", label: "SVG" },
                    { id: "PDF", label: "PDF" },
                  ]}
                />
              </div>
              {batchFormat === "PNG" && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-on-surface">{t("studio.download.sizePx", {}, "Size (px)")}</div>
                  <SegmentedControl
                    size="md"
                    value={batchSize}
                    onChange={(s) => setBatchSize(s)}
                    options={[
                      { id: "512", label: "512" },
                      { id: "1024", label: "1024" },
                      { id: "2048", label: "2048" },
                    ]}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleBatchDownload}
              disabled={isBatchGenerating || !batchDataColumn}
              className="flex w-full py-3.5 px-5 rounded-lg font-semibold items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-on-brand disabled:opacity-50 transition-colors text-sm cursor-pointer"
            >
              {isBatchGenerating ? (
                <>
                  <Loader2 className="animate-spin w-6 h-6" />{" "}
                  {batchProgress
                    ? t(
                        "studio.download.batchProgress",
                        { current: batchProgress.current, total: batchProgress.total },
                        `Generating ${batchProgress.current} / ${batchProgress.total}...`
                      )
                    : t("studio.download.generatingBatch", {}, "Generating Batch Archive...")}
                </>
              ) : (
                <><Zap className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" /> {t("studio.download.downloadZip", { count: batchCsvRows.length > 50 ? 50 : batchCsvRows.length }, `Generate & Download ZIP (${batchCsvRows.length > 50 ? 50 : batchCsvRows.length} items)`)}</>
              )}
            </button>
            <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t("studio.download.batchLocalNotice", {}, "Processed 100% locally in your browser — CSV data stays on your device.")}</span>
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <div className="text-sm font-semibold text-on-surface block">{t("studio.download.selectFormat", {}, "Select Format")}</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: "PNG", Icon: Image },
            { id: "SVG", Icon: Spline },
            { id: "PDF", Icon: FileText },
            { id: "GIF", Icon: Film },
          ].map((fmt) => {
            const FmtIcon = fmt.Icon;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => {
                  setDownloadFormat(fmt.id as any);
                  if (fmt.id === "GIF" && (!downloadSize || downloadSize > 1024)) {
                    setDownloadSize(560);
                  }
                }}
                className={`p-3 rounded-md border flex flex-col items-center text-center transition-colors cursor-pointer ${downloadFormat === fmt.id
                  ? "bg-surface-container-low border-primary text-on-surface font-semibold"
                  : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface"
                  }`}
              >
                <FmtIcon className="w-5 h-5 mb-1.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-sm font-semibold">{fmt.id}</span>
              </button>
            );
          })}
        </div>
        {isAnimatedSetting && downloadFormat !== "GIF" && (
          <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-surface-container-low border border-outline-variant text-xs">
            <span className="font-medium text-on-surface">
              {t("studio.download.animatedHint", {}, "Kinetic motion is active. Export as GIF to keep animation.")}
            </span>
            <button
              type="button"
              onClick={() => {
                setDownloadFormat("GIF");
                if (!downloadSize || downloadSize > 1024) setDownloadSize(560);
              }}
              className="shrink-0 px-3 py-1.5 rounded-md bg-brand hover:bg-brand-hover text-on-brand font-semibold transition-colors cursor-pointer"
            >
              {t("studio.download.switchToGifBtn", {}, "Use GIF")}
            </button>
          </div>
        )}
      </div>

      {showResolutionSelector && (
        <div className="space-y-3 border-t border-outline-variant pt-6">
          <div className="flex justify-between items-center">
            <div className="text-sm font-semibold text-on-surface block">
              {t("studio.download.outputResolution", {}, "Output Resolution")}
            </div>
            <span className="text-xs font-mono text-on-surface-variant">
              {isGifFormat
                ? `${effectiveGifSize} x ${effectiveGifSize} px`
                : (isVectorFmt && !vectorEligible)
                  ? `${effectiveHybridSize} x ${effectiveHybridSize} px`
                  : downloadSize === 0
                    ? `${t("studio.download.nativePreset", {}, "Native")} (${nativeEstimate.nativePx} x ${nativeEstimate.nativePx} px)`
                    : `${downloadSize} x ${downloadSize} px`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(isGifFormat
              ? [
                  { size: 480, label: "480px" },
                  { size: 560, label: "560px" },
                  { size: 720, label: "720px" },
                  { size: 1024, label: "1024px" },
                ]
              : (isVectorFmt && !vectorEligible)
                ? [
                    { size: 2048, label: "2048px" },
                    { size: 4096, label: "4K (4096px)" },
                    { size: 8192, label: "8K (8192px)" },
                  ]
                : [
                    { size: 0, label: t("studio.download.nativePreset", {}, "Native") },
                    { size: 512, label: "512px" },
                    { size: 1024, label: "1024px" },
                    { size: 2048, label: "2048px" },
                    { size: 4096, label: "4K (4096px)" },
                    { size: 8192, label: "8K (8192px)" },
                  ]
            ).map((opt) => {
              const activeRes = isGifFormat
                ? effectiveGifSize === opt.size
                : (isVectorFmt && !vectorEligible)
                  ? effectiveHybridSize === opt.size
                  : downloadSize === opt.size;
              return (
              <button
                key={opt.size}
                type="button"
                onClick={() => setDownloadSize(opt.size)}
                className={`flex-1 min-w-[60px] py-2 px-1.5 rounded-md border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                  activeRes
                    ? "bg-surface-container-low text-on-surface border-primary"
                    : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface"
                }`}
              >
                {opt.label}
              </button>
            );})}
          </div>
          {!isGifFormat && downloadSize >= 4096 && (
            <div className="flex items-start gap-2 text-amber-800 bg-amber-50/75 px-3 py-2.5 rounded-md border border-amber-300/80 mt-3">
              <Info className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
              <div className="text-xs font-medium leading-relaxed space-y-1">
                <p>
                  {t("studio.download.largeSizeWarning", { size: downloadSize, delay: downloadSize === 8192 ? '10-20' : '3-5' }, `Generating at ${downloadSize}px takes significantly more processing power. Please expect a ${downloadSize === 8192 ? '10-20' : '3-5'} second delay.`)}
                </p>
                {downloadSize >= 8192 && isAppleMobileWebKit() && (
                  <p>
                    {t("studio.download.ios8kNotice", {}, "iOS Safari may limit 8K (8192px) canvas memory; 4K (4096px) is recommended on mobile or an online fallback will be used.")}
                  </p>
                )}
              </div>
            </div>
          )}
          <div className="bg-surface-container-low/60 rounded-lg px-3.5 py-2.5 border border-outline-variant mt-3">
            <Switch
              name="native_resolution"
              ariaLabel={t("studio.a11y.nativeResToggle", {}, "Use native module resolution without stretching")}
              checked={noStretching}
              onChange={(checked) => setNoStretching(checked)}
              label={t("studio.download.nativeResTitle", {}, "Native Resolution (No Stretching)")}
              description={t("studio.download.nativeResDesc", {}, "Generates exact target size natively. Uncheck to use smooth upscaling for complex shapes.")}
            />
          </div>
        </div>
      )}

      {downloadFormat === "SVG" && (
        <div className="bg-surface-container-low/60 rounded-lg p-3.5 border border-outline-variant space-y-1.5 text-xs text-on-surface-variant leading-relaxed">
          <div className="flex items-center gap-2 font-semibold text-on-surface text-sm">
            <Spline className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {vectorEligible
              ? t("studio.download.svgTitlePure", {}, "SVG Pure Vector Mode (<path>)")
              : t("studio.download.svgTitleCustom", {}, "SVG Hybrid Raster Mode (Hi-Res Container)")}
          </div>
          <p>
            {vectorEligible
              ? t("studio.download.svgDetailsPure", {}, "Pure mathematical vector XML (<path>) covering dot shapes, eyes, gradients, frames, and vector logos with zero pixelation.")
              : t("studio.download.svgDetailsCustom", {}, "Photo background, halftone grain, or uploaded raster image active. Exports in a high-resolution (2048px+) container to preserve bitmap details.")}
          </p>
        </div>
      )}

      {downloadFormat === "PDF" && (
        <div className="bg-surface-container-low/60 rounded-lg p-3.5 border border-outline-variant space-y-1.5 text-xs text-on-surface-variant leading-relaxed">
          <div className="flex items-center gap-2 font-semibold text-on-surface text-sm">
            <FileText className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {vectorEligible
              ? t("studio.download.pdfTitlePure", {}, "PDF Pure Vector Print Document")
              : t("studio.download.pdfTitle", {}, "PDF Document Generation Details")}
          </div>
          <p>
            {vectorEligible
              ? t("studio.download.pdfDetailsPure", {}, "Outputs native vector PDF paths and embedded TrueType typography (zero raster bitmaps) at 300 DPI print dimensions.")
              : t("studio.download.pdfDetails", {}, "Outputs as a high-resolution 300 DPI print-ready document preserving raster photo textures.")}
          </p>
        </div>
      )}

      {downloadFormat === "GIF" && (
        <div className="bg-surface-container-low/60 rounded-lg p-3.5 border border-outline-variant space-y-1.5 text-xs text-on-surface-variant leading-relaxed">
          <div className="flex items-center gap-2 font-semibold text-on-surface text-sm">
            <Film className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.download.gifTitle", {}, "Looping GIF89a Animated QR (20 Frames)")}
          </div>
          <p>
            {isAnimatedSetting
              ? t("studio.download.gifDetails", {}, "Encodes 20 looping frames with crisp vector edges and scannable contrast lock on every frame.")
              : t("studio.download.gifDefaultNotice", {}, "No motion effect selected yet. Exporting GIF will automatically apply Liquid Shimmer.")}
          </p>
        </div>
      )}

      <div className="space-y-2.5 border-t border-outline-variant pt-6">
        <div className="text-sm font-semibold text-on-surface block">
          {t("studio.download.fileName", {}, "File Name")}
        </div>
        <div className="relative flex items-center">
          <input name="custom_filename" aria-label={t("studio.a11y.customFilenameInput", {}, "Custom download file name")}
            type="text"
            placeholder={`GenerateCustomQR-${settings.contentType}`}
            value={customFilename}
            onChange={(e) => setCustomFilename(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-md text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-accent font-medium text-sm transition-colors"
          />
          <span className="absolute right-3 text-xs font-mono font-semibold text-on-surface-variant uppercase">
            .{downloadFormat.toLowerCase()}
          </span>
        </div>
      </div>

      <div className="mb-6 mt-2">
        <ScannabilityAlert
          show={
            scannability.issueItems.length > 0 ||
            (isLogoActive(settings) && (settings.logo_size_ratio > 0.18 || settings.logo_clear_size > 0.5)) ||
            settings.quiet_zone < 4
          }
          message={scannability.issueItems.length > 0
            ? scannability.issueItems.map((item) => t(item.key, item.params || {}, item.fallback)).join(' ')
            : t("studio.download.scannabilityWarning", {}, "You have modified scannability settings from their defaults. Please test the QR scan first to ensure it scans reliably.")}
        />
      </div>

      <div className="flex border-t border-outline-variant pt-6 flex-col sm:flex-row gap-3">
        <button
          onClick={handleDownloadCustom}
          disabled={isDownloading || isCopying}
          className={`flex-1 py-3 px-5 rounded-lg font-semibold flex items-center justify-center gap-2.5 transition-colors text-sm cursor-pointer ${downloadSuccess
            ? "bg-zinc-900 text-white border border-emerald-700/60"
            : isDownloading
              ? "bg-brand/80 text-on-brand cursor-wait"
              : "bg-brand hover:bg-brand-hover text-on-brand"
            } disabled:opacity-60 disabled:cursor-not-allowed`}
        >
          {isDownloading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>
                {downloadSize >= 4096 && (downloadFormat === "PNG" || !vectorEligible)
                  ? t("studio.download.renderingRes", { res: downloadSize === 8192 ? '8K' : '4K', size: downloadSize }, `Rendering ${downloadSize === 8192 ? '8K' : '4K'} (${downloadSize}px)...`)
                  : t("studio.download.rendering", { format: downloadFormat }, `Rendering High-Res ${downloadFormat}...`)
                }
              </span>
            </>
          ) : downloadSuccess ? (
            <>
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" strokeWidth={2} aria-hidden="true" />
              <span>{t("studio.download.success", {}, "Downloaded Successfully!")}</span>
            </>
          ) : (
            <>
              <Download className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>
                {downloadFormat === "PNG"
                  ? `${t("studio.download.downloadPng", {}, "Download PNG")} (${downloadSize}px)`
                  : downloadFormat === "GIF"
                    ? `${t("studio.download.downloadGif", {}, "Download GIF")} (${effectiveGifSize}px)`
                    : downloadFormat === "SVG"
                      ? t("studio.download.downloadSvg", {}, "Download SVG")
                      : t("studio.download.downloadPdf", {}, "Download PDF")
                }
              </span>
            </>
          )}
        </button>

        <button
          onClick={handleCopyToClipboard}
          disabled={isDownloading || isCopying}
          className={`py-3 px-5 rounded-lg font-semibold flex items-center justify-center gap-2 border transition-colors text-sm cursor-pointer ${copySuccess
            ? "bg-zinc-900 text-white border-emerald-700/60"
            : isCopying
              ? "bg-surface-container-low text-on-surface cursor-wait border-outline-variant"
              : "bg-surface-container-lowest border-outline text-on-surface hover:bg-surface-container-low"
            } disabled:opacity-60 disabled:cursor-not-allowed`}
        >
          {isCopying ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t("studio.download.copying", {}, "Copying...")}</span>
            </>
          ) : copySuccess ? (
            <>
              <CheckCircle2 className="w-[18px] h-[18px] shrink-0 text-emerald-400" strokeWidth={2} aria-hidden="true" />
              <span>{t("studio.download.copied", {}, "Copied!")}</span>
            </>
          ) : (
            <>
              <Copy className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.download.copyClipboard", {}, "Copy to Clipboard")}</span>
            </>
          )}
        </button>
      </div>

      {/* Clean Monochromatic Notice */}
      <div className="pt-2 border-t border-outline-variant/60">
        <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-md bg-surface-container-low/60 border border-outline-variant text-xs text-on-surface-variant">
          <Info className="w-4 h-4 text-on-surface shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-[11px] sm:text-xs leading-relaxed">
            <strong className="text-on-surface font-semibold">{t("studio.download.advisoryTitle", {}, "Important Notice")}:</strong>{" "}
            {t("studio.download.advisoryDesc", {}, "Custom colors, dots, and logos can affect scan reliability. Test your exported QR code on at least two devices before printing or publishing.")}
          </p>
        </div>
      </div>

      {/* Trust Badge */}
      <div className="flex items-center justify-center gap-4 pt-1 flex-wrap">
        {[
          { Icon: Ban, label: t("studio.download.noWatermark", {}, "No watermarks") },
          { Icon: UserX, label: t("studio.download.noSignup", {}, "No sign-up") },
          { Icon: Lock, label: t("studio.download.privateFiles", {}, "Files stay private") },
        ].map(({ Icon: TrustIcon, label }) => (
          <div key={label} className="flex items-center gap-1.5 text-[11px] text-on-surface-variant font-medium">
            <TrustIcon className="w-3.5 h-3.5 text-on-surface shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
