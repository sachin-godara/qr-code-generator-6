import React from 'react';
import { Grid2x2, Maximize2, ShieldCheck } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import { ScannabilityAlert } from '@/components/ui/ScannabilityAlert';
import type { NativeQRSizeEstimate } from '@/engines/clientQR';
import type { QRSettings } from '@/types/qr';

interface TechnicalQRControlsProps {
  t: (key: string, params?: Record<string, any>, fallback?: string) => string;
  settings: QRSettings;
  updateSettings: (updates: Partial<QRSettings>) => void;
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  nativeEstimate: NativeQRSizeEstimate;
}

export function TechnicalQRControls({
  t,
  settings,
  updateSettings,
  downloadSize,
  setDownloadSize,
  nativeEstimate,
}: TechnicalQRControlsProps) {
  return (
    <>
      {/* Error Correction Level */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <ShieldCheck className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.advanced.errorCorrection")}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
            {settings.error_correction === "L" && t("studio.advanced.ecLow")}
            {settings.error_correction === "M" && t("studio.advanced.ecMedium")}
            {settings.error_correction === "Q" && t("studio.advanced.ecQuartile")}
            {settings.error_correction === "H" && t("studio.advanced.ecHigh")}
          </span>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3">
          {[
            { id: "L", name: t("studio.advanced.levelLow", {}, "Low"), desc: t("studio.advanced.ecLow") },
            { id: "M", name: t("studio.advanced.levelMedium", {}, "Medium"), desc: t("studio.advanced.ecMedium") },
            { id: "Q", name: t("studio.advanced.levelQuartile", {}, "High"), desc: t("studio.advanced.ecQuartile") },
            { id: "H", name: t("studio.advanced.levelHigh", {}, "Max"), desc: t("studio.advanced.ecHigh") },
          ].map((level) => (
            <button
              key={level.id}
              onClick={() => updateSettings({ error_correction: level.id as any })}
              className={`p-3 sm:p-3.5 rounded-xl border flex flex-col items-center justify-center transition-all duration-200 ${settings.error_correction === level.id
                ? "bg-primary/10 border-primary text-primary font-bold shadow-sm"
                : "border-outline-variant bg-white text-on-surface hover:bg-surface-container-highest"
                }`}
            >
              <span className="text-xs sm:text-sm font-bold text-center">{level.id} - {level.name}</span>
              <span className="text-[10px] sm:text-[11px] text-on-surface-variant mt-0.5 truncate max-w-full px-1">{level.desc}</span>
            </button>
          ))}
        </div>
        <ScannabilityAlert
          show={settings.error_correction !== "H"}
          message={t("studio.advanced.testScanRecommended", {}, "Test scan recommended")}
          compact={true}
        />
      </div>

      {/* Quiet Zone (Border Width) */}
      <div className="space-y-3 border-t border-outline-variant pt-6">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <Maximize2 className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.advanced.quietZone")}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
            {settings.quiet_zone}
          </span>
        </div>

        <Slider min="0"
          max="10"
          name="quiet_zone_slider"
          aria-label={t("studio.advanced.quietZone")}
          value={settings.quiet_zone}
          onChange={(val) => updateSettings({ quiet_zone: val })}
        />
        <ScannabilityAlert
          show={settings.quiet_zone < 4}
          message={t("studio.advanced.quietZoneWarning", {}, "Below 4 modules: scanners may fail — test scan recommended.")}
          compact={true}
        />
        <div className="flex justify-between text-[11px] text-on-surface-variant font-semibold px-1">
          <span>0</span>
          <span>4</span>
          <span>10</span>
        </div>
      </div>

      {/* Box Size (Resolution / Module Size) */}
      <div className="space-y-3 border-t border-outline-variant pt-6">
        <div className="flex justify-between items-center gap-2">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <Grid2x2 className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.advanced.boxSize", {}, "Module Size (Resolution)")}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg shrink-0">
            {settings.box_size ?? 10}px · {nativeEstimate.nativePx}×{nativeEstimate.nativePx}px
          </span>
        </div>

        <Slider min="1"
          max="30"
          name="module_box_size_slider"
          aria-label={t("studio.advanced.boxSize")}
          value={settings.box_size ?? 10}
          onChange={(val) => updateSettings({ box_size: val })}
        />
        <div className="flex justify-between text-[11px] text-on-surface-variant font-semibold px-1">
          <span>1px ({t("studio.advanced.compact", {}, "Compact")})</span>
          <span>10px ({t("studio.advanced.standard", {}, "Standard")})</span>
          <span>30px ({t("studio.advanced.ultraHd", {}, "Ultra HD")})</span>
        </div>
        <div className="flex items-center justify-between gap-2 bg-surface-container-low border border-outline-variant/60 rounded-xl px-3 py-2 text-[11px] text-on-surface-variant">
          <span className="leading-snug">
            {downloadSize === 0
              ? t("studio.advanced.boxSizeNativeActive", { px: nativeEstimate.nativePx }, `Native mode active — preview & PNG export at ${nativeEstimate.nativePx}×${nativeEstimate.nativePx} px.`)
              : t("studio.advanced.boxSizeHint", { size: downloadSize }, `Pixels per QR square for Native & SVG outputs. Preview & Download currently auto-fit to ${downloadSize}px.`)}
          </span>
          {downloadSize !== 0 ? (
            <button
              type="button"
              onClick={() => setDownloadSize(0)}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-bold transition-colors"
            >
              {t("studio.advanced.useNativeBtn", {}, "Use Native")}
            </button>
          ) : (
            <span className="shrink-0 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 font-bold">
              {t("studio.advanced.nativeActiveBadge", {}, "Native On")}
            </span>
          )}
        </div>
      </div>

    </>
  );
}
