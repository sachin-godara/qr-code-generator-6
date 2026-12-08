import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  ScanQrCode,
  SlidersHorizontal,
} from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import { ScannabilityAlert } from '@/components/ui/ScannabilityAlert';
import type { QRSettings } from '@/types/qr';

interface HalftoneFineTuningDrawerProps {
  t: (key: string, params?: Record<string, any>, fallback?: string) => string;
  settings: QRSettings;
  updateSettings: (updates: Partial<QRSettings>) => void;
  isHalftoneActive: boolean;
  effectiveHalftoneMode: NonNullable<QRSettings['halftone_mode']>;
  coreRatio: number;
  artBlur: number;
  artContrast: number;
  artVignette: number;
  showHalftoneAdvanced: boolean;
  setShowHalftoneAdvanced: React.Dispatch<React.SetStateAction<boolean>>;
  isVerifyingHalftone: boolean;
  halftoneVerifyMsg: { ok: boolean; text: string } | null;
  setHalftoneVerifyMsg: (msg: { ok: boolean; text: string } | null) => void;
  handleVerifyHalftone: () => Promise<void>;
}

export function HalftoneFineTuningDrawer({
  t,
  settings,
  updateSettings,
  isHalftoneActive,
  effectiveHalftoneMode,
  coreRatio,
  artBlur,
  artContrast,
  artVignette,
  showHalftoneAdvanced,
  setShowHalftoneAdvanced,
  isVerifyingHalftone,
  halftoneVerifyMsg,
  setHalftoneVerifyMsg,
  handleVerifyHalftone,
}: HalftoneFineTuningDrawerProps) {
  return (
    <>
            {/* Halftone Primary Controls + Collapsible Fine-Tuning Drawer */}
            {isHalftoneActive && (() => {
              const fineTuningCount =
                ((settings.halftone_pip_shape || "circle") !== "circle" ? 1 : 0) +
                ((settings.halftone_min_version ?? 0) !== 0 ? 1 : 0) +
                (artBlur > 0 ? 1 : 0) +
                (artContrast !== 100 ? 1 : 0) +
                (artVignette > 0 ? 1 : 0) +
                (settings.halftone_bleed_quiet_zone === false ? 1 : 0) +
                (settings.halftone_adaptive === false ? 1 : 0) +
                (settings.halftone_protect_alignment === false ? 1 : 0);

              return (
                <div className="space-y-3 pt-2 border-t border-outline-variant/30">
                  <ScannabilityAlert
                    show={settings.error_correction !== "H"}
                    message={t("studio.halftone.ecRecommendedHint")}
                    compact={true}
                  />

                  {/* Primary Core Ratio Slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <div className="text-xs font-semibold text-on-surface">{t("studio.halftone.coreRatio")}</div>
                      <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                        {Math.round(coreRatio * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label={t("studio.halftone.coreRatio")}
                      min="0.28"
                      max="0.58"
                      step="0.02"
                      value={coreRatio}
                      onChange={(e) => {
                        setHalftoneVerifyMsg(null);
                        updateSettings({ halftone_core_ratio: parseFloat(e.target.value) });
                      }}
                      className="w-full accent-primary h-2 bg-surface-container rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-on-surface-variant font-semibold">
                      <span>{t("studio.halftone.moreArt")}</span>
                      <span>{t("studio.halftone.balanced")}</span>
                      <span>{t("studio.halftone.maxScan")}</span>
                    </div>
                  </div>

                  {/* Collapsible Studio Fine-Tuning Accordion */}
                  <div className="rounded-xl border border-outline-variant/60 bg-white/70 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowHalftoneAdvanced((v) => !v)}
                      aria-expanded={showHalftoneAdvanced}
                      className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-on-surface hover:bg-surface-container/50 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span>{t("studio.halftone.fineTuningTitle")}</span>
                        {fineTuningCount > 0 && (
                          <span className="text-[10px] font-mono bg-primary/15 text-primary px-1.5 py-0.5 rounded-full">
                            {fineTuningCount}
                          </span>
                        )}
                      </span>
                      {showHalftoneAdvanced ? (
                        <ChevronUp className="w-4 h-4 text-on-surface-variant shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>

                    {showHalftoneAdvanced && (
                      <div className="p-3 pt-2 border-t border-outline-variant/40 space-y-3.5 bg-white">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-on-surface">{t("studio.halftone.pipShape")}</div>
                            <div className="grid grid-cols-5 gap-1">
                              {[
                                { id: "circle", glyph: "●", label: t("studio.halftone.shapeCircle") },
                                { id: "rounded", glyph: "▢", label: t("studio.halftone.shapeRounded") },
                                { id: "square", glyph: "■", label: t("studio.halftone.shapeSquare") },
                                { id: "diamond", glyph: "◆", label: t("studio.halftone.shapeDiamond") },
                                { id: "plus", glyph: "✚", label: t("studio.halftone.shapePlus") },
                              ].map((shape) => (
                                <button
                                  key={shape.id}
                                  type="button"
                                  aria-pressed={(settings.halftone_pip_shape || "circle") === shape.id}
                                  onClick={() => updateSettings({ halftone_pip_shape: shape.id as any })}
                                  className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors ${
                                    (settings.halftone_pip_shape || "circle") === shape.id
                                      ? "bg-primary/10 border-primary text-primary shadow-sm"
                                      : "bg-white border-outline-variant text-on-surface hover:bg-surface-container"
                                  }`}
                                >
                                  <span className="text-[11px] leading-none">{shape.glyph}</span>
                                  <span className="truncate w-full text-center">{shape.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-on-surface">{t("studio.halftone.detailDensity")}</div>
                            <div className="grid grid-cols-4 gap-1">
                              {[
                                { val: 0, label: t("studio.halftone.densityAuto") },
                                { val: 4, label: t("studio.halftone.densityMedium") },
                                { val: 5, label: t("studio.halftone.densityStandard") },
                                { val: 7, label: t("studio.halftone.densityHigh") },
                              ].map((dens) => (
                                <button
                                  key={dens.val}
                                  type="button"
                                  onClick={() => updateSettings({ halftone_min_version: dens.val })}
                                  className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold transition-colors ${
                                    (settings.halftone_min_version ?? 0) === dens.val
                                      ? "bg-primary/10 border-primary text-primary"
                                      : "bg-white border-outline-variant text-on-surface hover:bg-surface-container"
                                  }`}
                                >
                                  {dens.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {(effectiveHalftoneMode === "mosaic" || effectiveHalftoneMode === "glass_mosaic") && (
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <div className="text-[11px] font-semibold text-on-surface-variant">{t("studio.halftone.mosaicGap")}</div>
                              <span className="text-[11px] font-mono font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                                {Math.round((settings.halftone_mosaic_gap ?? 0.06) * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              aria-label={t("studio.halftone.mosaicGap")}
                              min="0"
                              max="0.18"
                              step="0.02"
                              value={settings.halftone_mosaic_gap ?? 0.06}
                              onChange={(e) => updateSettings({ halftone_mosaic_gap: parseFloat(e.target.value) })}
                              className="w-full accent-primary h-1.5 bg-surface-container rounded-lg appearance-none cursor-pointer"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <div className="text-[11px] font-semibold text-on-surface-variant truncate">{t("studio.halftone.artBlur")}</div>
                              <span className="text-[10px] font-mono font-bold text-primary">{artBlur.toFixed(1)}px</span>
                            </div>
                            <input
                              type="range"
                              aria-label={t("studio.halftone.artBlur")}
                              min="0"
                              max="10"
                              step="0.5"
                              value={artBlur}
                              onChange={(e) => updateSettings({ halftone_art_blur: parseFloat(e.target.value) })}
                              className="w-full accent-primary h-1.5 bg-surface-container rounded-lg appearance-none cursor-pointer"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <div className="text-[11px] font-semibold text-on-surface-variant truncate">{t("studio.halftone.artContrast")}</div>
                              <span className="text-[10px] font-mono font-bold text-primary">{artContrast}%</span>
                            </div>
                            <input
                              type="range"
                              aria-label={t("studio.halftone.artContrast")}
                              min="50"
                              max="150"
                              step="5"
                              value={artContrast}
                              onChange={(e) => updateSettings({ halftone_art_contrast: parseInt(e.target.value, 10) })}
                              className="w-full accent-primary h-1.5 bg-surface-container rounded-lg appearance-none cursor-pointer"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <div className="text-[11px] font-semibold text-on-surface-variant truncate">{t("studio.halftone.artVignette")}</div>
                              <span className="text-[10px] font-mono font-bold text-primary">{artVignette}%</span>
                            </div>
                            <input
                              type="range"
                              aria-label={t("studio.halftone.artVignette")}
                              min="0"
                              max="100"
                              step="5"
                              value={artVignette}
                              onChange={(e) => updateSettings({ halftone_vignette: parseInt(e.target.value, 10) })}
                              className="w-full accent-primary h-1.5 bg-surface-container rounded-lg appearance-none cursor-pointer"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-1.5 pt-1">
                          <label
                            title={t("studio.halftone.bleedQuietZoneHint")}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-outline-variant/50 cursor-pointer hover:bg-surface-container/30"
                          >
                            <span className="text-[11px] font-semibold text-on-surface">{t("studio.halftone.bleedQuietZone")}</span>
                            <input
                              type="checkbox"
                              checked={settings.halftone_bleed_quiet_zone !== false}
                              onChange={(e) => updateSettings({ halftone_bleed_quiet_zone: e.target.checked })}
                              className="w-4 h-4 accent-primary cursor-pointer shrink-0"
                            />
                          </label>

                          <label
                            title={t("studio.halftone.adaptiveHint")}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-outline-variant/50 cursor-pointer hover:bg-surface-container/30"
                          >
                            <span className="text-[11px] font-semibold text-on-surface">{t("studio.halftone.adaptiveLuminance")}</span>
                            <input
                              type="checkbox"
                              checked={settings.halftone_adaptive !== false}
                              onChange={(e) => updateSettings({ halftone_adaptive: e.target.checked })}
                              className="w-4 h-4 accent-primary cursor-pointer shrink-0"
                            />
                          </label>

                          <label
                            title={t("studio.halftone.protectAlignmentHint")}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-outline-variant/50 cursor-pointer hover:bg-surface-container/30"
                          >
                            <span className="text-[11px] font-semibold text-on-surface">{t("studio.halftone.protectAlignment")}</span>
                            <input
                              type="checkbox"
                              checked={settings.halftone_protect_alignment !== false}
                              onChange={(e) => updateSettings({ halftone_protect_alignment: e.target.checked })}
                              className="w-4 h-4 accent-primary cursor-pointer shrink-0"
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Verify & Auto-Tune Button */}
                  <div className="pt-0.5 space-y-2">
                    <button
                      type="button"
                      disabled={isVerifyingHalftone}
                      onClick={handleVerifyHalftone}
                      className="w-full py-2 px-3 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/15 text-primary text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      {isVerifyingHalftone ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <ScanQrCode className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      )}
                      <span>{isVerifyingHalftone ? t("studio.halftone.verifying") : t("studio.halftone.verifyButton")}</span>
                    </button>

                    {halftoneVerifyMsg && (
                      <div
                        className={`p-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 border ${
                          halftoneVerifyMsg.ok
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-amber-50 border-amber-200 text-amber-900"
                        }`}
                      >
                        {halftoneVerifyMsg.ok ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        )}
                        <span>{halftoneVerifyMsg.text}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
    </>
  );
}
