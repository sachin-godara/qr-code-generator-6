import React from 'react';
import { Grid2x2, Maximize2, RotateCcw, ShieldCheck } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import { ScannabilityAlert } from '@/components/ui/ScannabilityAlert';
import type { NativeQRSizeEstimate } from '@/engines/clientQR';
import type { QRSettings } from '@/types/qr';
import {
  EC_RECOVERY_PERCENT,
  estimateLogoCodewordImpact,
  getRecommendedErrorCorrection,
  isHalftoneActive,
  isLogoActive,
  isSilhouetteActive,
  normalizeECLevel,
} from '@/utils/errorCorrection';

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
  const ecLevel = normalizeECLevel(settings.error_correction, 'M');
  const rec = getRecommendedErrorCorrection(settings);
  const hasLogo = isLogoActive(settings);
  const isHalftone = isHalftoneActive(settings);
  const isSilhouette = isSilhouetteActive(settings);
  const isManual = Boolean(settings.error_correction_manual);
  const logoImpact = hasLogo ? estimateLogoCodewordImpact(settings, nativeEstimate.modulesCount) : null;
  const maxRecovery = EC_RECOVERY_PERCENT[ecLevel];
  const needsHigherEcForLogoOrArt =
    ((hasLogo || isHalftone) && (ecLevel === 'L' || ecLevel === 'M')) ||
    (isSilhouette && ecLevel === 'L') ||
    Boolean(logoImpact && logoImpact.estimatedCodewordLossPercent > maxRecovery);

  return (
    <>
      {/* Error Correction Level */}
      <div className="space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <ShieldCheck className="w-[18px] h-[18px] text-on-surface shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.advanced.errorCorrection")}
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant text-on-surface-variant">
              {isManual
                ? t("studio.advanced.ecManualBadge", {}, "Manual")
                : t("studio.advanced.ecAutoBadge", { level: rec.recommended }, `Auto · ${rec.recommended}`)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isManual && (
              <button
                type="button"
                onClick={() => updateSettings({ error_correction_manual: false })}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                {t("studio.advanced.resetAutoEc", { level: rec.recommended }, `Use Auto (${rec.recommended})`)}
              </button>
            )}
            <span className="text-xs font-mono text-on-surface-variant">
              V{nativeEstimate.version} · {nativeEstimate.modulesCount}×{nativeEstimate.modulesCount}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
          {[
            { id: "L", name: t("studio.advanced.levelLow", {}, "Low"), desc: t("studio.advanced.ecLow") },
            { id: "M", name: t("studio.advanced.levelMedium", {}, "Medium"), desc: t("studio.advanced.ecMedium") },
            { id: "Q", name: t("studio.advanced.levelQuartile", {}, "High"), desc: t("studio.advanced.ecQuartile") },
            { id: "H", name: t("studio.advanced.levelHigh", {}, "Max"), desc: t("studio.advanced.ecHigh") },
          ].map((level) => (
            <button
              key={level.id}
              type="button"
              onClick={() => updateSettings({ error_correction: level.id as any, error_correction_manual: true })}
              className={`p-2.5 sm:p-3 rounded-md border flex flex-col items-center justify-center transition-colors cursor-pointer ${ecLevel === level.id
                ? "bg-surface-container-low border-primary text-on-surface font-semibold"
                : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface"
                }`}
            >
              <span className="text-xs sm:text-sm font-semibold text-center">{level.id} · {level.name}</span>
              <span className="text-[11px] text-on-surface-variant mt-0.5 truncate max-w-full px-1">{level.desc}</span>
            </button>
          ))}
        </div>
        <ScannabilityAlert
          show={needsHigherEcForLogoOrArt}
          message={
            logoImpact && logoImpact.estimatedCodewordLossPercent > maxRecovery
              ? t(
                  "studio.scannability.logoExceedsEc",
                  { cleared: logoImpact.estimatedCodewordLossPercent, ec: ecLevel, max: maxRecovery },
                  `Logo and clearance cover ~${logoImpact.estimatedCodewordLossPercent}% of codeword recovery capacity (exceeds ${ecLevel}'s ${maxRecovery}% limit).`
                )
              : t(
                  "studio.advanced.ecUpgradeRecommended",
                  { level: rec.recommended },
                  `Level ${rec.recommended} recommended when using logos or halftone art.`
                )
          }
          compact={true}
        />
        <ScannabilityAlert
          show={nativeEstimate.wasSteppedDown}
          message={t(
            "studio.advanced.ecSteppedDownNotice",
            { requested: ecLevel, effective: nativeEstimate.effectiveEC },
            `Payload size exceeded ${ecLevel} capacity and stepped down to ${nativeEstimate.effectiveEC} to fit.`
          )}
          compact={true}
        />
      </div>

      {/* Quiet Zone (Border Width) */}
      <div className="space-y-3 border-t border-outline-variant pt-6">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <Maximize2 className="w-[18px] h-[18px] text-on-surface shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.advanced.quietZone")}
          </div>
          <span className="text-xs font-mono text-on-surface-variant">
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
          message={t("studio.advanced.quietZoneWarning", {}, "Below 4 modules: scanners may fail. Test scan recommended.")}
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
            <Grid2x2 className="w-[18px] h-[18px] text-on-surface shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.advanced.boxSize", {}, "Module Size (Resolution)")}
          </div>
          <span className="text-xs font-mono text-on-surface-variant shrink-0">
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
        <div className="flex justify-between text-[11px] text-on-surface-variant font-medium px-0.5">
          <span>1px ({t("studio.advanced.compact", {}, "Compact")})</span>
          <span>10px ({t("studio.advanced.standard", {}, "Standard")})</span>
          <span>30px ({t("studio.advanced.ultraHd", {}, "Ultra HD")})</span>
        </div>
        <div className="flex items-center justify-between gap-2 bg-surface-container-low/60 border border-outline-variant rounded-md px-3 py-2 text-xs text-on-surface-variant">
          <span className="leading-snug">
            {downloadSize === 0
              ? t("studio.advanced.boxSizeNativeActive", { px: nativeEstimate.nativePx }, `Native mode active: preview & PNG export at ${nativeEstimate.nativePx}×${nativeEstimate.nativePx} px.`)
              : t("studio.advanced.boxSizeHint", { size: downloadSize }, `Pixels per QR square for Native & SVG outputs. Preview & Download currently auto-fit to ${downloadSize}px.`)}
          </span>
          {downloadSize !== 0 ? (
            <button
              type="button"
              onClick={() => setDownloadSize(0)}
              className="shrink-0 px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-semibold transition-colors cursor-pointer"
            >
              {t("studio.advanced.useNativeBtn", {}, "Use Native")}
            </button>
          ) : (
            <span className="shrink-0 font-mono text-xs font-semibold text-emerald-700">
              {t("studio.advanced.nativeActiveBadge", {}, "Native On")}
            </span>
          )}
        </div>
      </div>

    </>
  );
}
