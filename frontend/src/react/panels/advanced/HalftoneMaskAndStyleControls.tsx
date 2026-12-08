import React from 'react';
import { CircleDot, Focus, Grip, type LucideIcon } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import type { QRSettings } from '@/types/qr';

interface HalftoneMaskAndStyleControlsProps {
  t: (key: string, params?: Record<string, any>, fallback?: string) => string;
  settings: QRSettings;
  updateSettings: (updates: Partial<QRSettings>) => void;
  hasLogoMask: boolean;
  hasMonogramMask: boolean;
  maskStyle: NonNullable<QRSettings['halftone_mask_style']>;
  maskScale: number;
  maskColorMode: NonNullable<QRSettings['halftone_mask_color_mode']>;
  maskCustomColor: string;
  isHalftoneActive: boolean;
  isPhotoOnlySource: boolean;
  effectiveHalftoneMode: NonNullable<QRSettings['halftone_mode']>;
  emblemClarity: NonNullable<QRSettings['halftone_emblem_clarity']>;
  halftoneRenderModes: Array<{
    id: Exclude<NonNullable<QRSettings['halftone_mode']>, 'none'>;
    Icon: LucideIcon;
    label: string;
  }>;
  renderMaskBackdropSchematic: (
    styleId: NonNullable<QRSettings['halftone_mask_style']>
  ) => React.ReactNode;
  setHalftoneVerifyMsg: (msg: { ok: boolean; text: string } | null) => void;
}

export function HalftoneMaskAndStyleControls({
  t,
  settings,
  updateSettings,
  hasLogoMask,
  hasMonogramMask,
  maskStyle,
  maskScale,
  maskColorMode,
  maskCustomColor,
  isHalftoneActive,
  isPhotoOnlySource,
  effectiveHalftoneMode,
  emblemClarity,
  halftoneRenderModes,
  renderMaskBackdropSchematic,
  setHalftoneVerifyMsg,
}: HalftoneMaskAndStyleControlsProps) {
  return (
    <>
            {/* Logo / Monogram Mask Styling Controls */}
            {(hasLogoMask || hasMonogramMask) && (
              <div className="space-y-3 pb-3 border-b border-outline-variant/30">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-on-surface">{t("studio.halftone.maskStyle")}</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: "soft_card" as const, label: t("studio.halftone.maskStyleSoft") },
                      { id: "bold_badge" as const, label: t("studio.halftone.maskStyleBold") },
                      { id: "clean_glyph" as const, label: t("studio.halftone.maskStyleClean") },
                      { id: "contour_echo" as const, label: t("studio.halftone.maskStyleContour") },
                      { id: "sticker_pop" as const, label: t("studio.halftone.maskStyleSticker") },
                      { id: "silhouette_glow" as const, label: t("studio.halftone.maskStyleGlow") },
                      { id: "etched_aura" as const, label: t("studio.halftone.maskStyleEtched") },
                    ].map((sOpt) => (
                      <button
                        key={sOpt.id}
                        type="button"
                        aria-pressed={maskStyle === sOpt.id}
                        onClick={() => {
                          setHalftoneVerifyMsg(null);
                          updateSettings({ halftone_mask_style: sOpt.id });
                        }}
                        className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                          maskStyle === sOpt.id
                            ? "bg-primary/10 border-primary text-primary shadow-sm ring-1 ring-primary/30"
                            : "bg-white border-outline-variant text-on-surface hover:bg-surface-container"
                        }`}
                      >
                        {renderMaskBackdropSchematic(sOpt.id)}
                        <span className="truncate w-full text-center">{sOpt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center gap-2">
                    <div className="text-xs font-semibold text-on-surface">{t("studio.halftone.maskSize")}</div>
                    <div className="flex items-center gap-1.5">
                      {Math.abs(maskScale - 1.0) > 0.01 && (
                        <button
                          type="button"
                          onClick={() => {
                            setHalftoneVerifyMsg(null);
                            updateSettings({ halftone_mask_scale: 1.0 });
                          }}
                          className="text-[10px] font-bold text-primary hover:underline px-1"
                        >
                          {t("studio.halftone.maskSizeReset")}
                        </button>
                      )}
                      <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                        {Math.round(maskScale * 100)}%
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    aria-label={t("studio.halftone.maskSize")}
                    min="0.50"
                    max="1.30"
                    step="0.05"
                    value={maskScale}
                    onChange={(e) => {
                      setHalftoneVerifyMsg(null);
                      updateSettings({ halftone_mask_scale: parseFloat(e.target.value) });
                    }}
                    className="w-full accent-primary h-2 bg-surface-container rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-on-surface-variant">
                    <span>50%</span>
                    <span>100%</span>
                    <span>130%</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-on-surface">{t("studio.halftone.maskPalette")}</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      {
                        id: "brand" as const,
                        label: hasLogoMask ? t("studio.halftone.paletteBrand") : t("studio.halftone.paletteAccent"),
                        swatchColor: hasLogoMask ? undefined : maskCustomColor,
                      },
                      ...(hasLogoMask
                        ? [{ id: "custom" as const, label: t("studio.halftone.paletteCustom"), swatchColor: maskCustomColor }]
                        : []),
                      {
                        id: "match_dots" as const,
                        label: t("studio.halftone.paletteMatchDots"),
                        swatchColor: settings.dots_color,
                      },
                    ].map((cOpt) => (
                      <button
                        key={cOpt.id}
                        type="button"
                        aria-pressed={maskColorMode === cOpt.id}
                        onClick={() => updateSettings({ halftone_mask_color_mode: cOpt.id })}
                        className={`py-1.5 px-3 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 transition-all ${
                          maskColorMode === cOpt.id
                            ? "bg-primary/10 border-primary text-primary shadow-sm"
                            : "bg-white border-outline-variant text-on-surface hover:bg-surface-container"
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full border border-black/15 shrink-0 ${
                            cOpt.swatchColor ? "" : "bg-gradient-to-tr from-sky-500 via-violet-500 to-rose-500"
                          }`}
                          style={cOpt.swatchColor ? { backgroundColor: cOpt.swatchColor } : undefined}
                        />
                        {cOpt.label}
                      </button>
                    ))}

                    {(maskColorMode === "custom" || (hasMonogramMask && maskColorMode === "brand")) && (
                      <label className="flex items-center gap-1.5 bg-white border border-outline-variant rounded-lg px-2 py-1 cursor-pointer">
                        <input
                          type="color"
                          aria-label={t("studio.halftone.maskPalette")}
                          value={maskCustomColor}
                          onChange={(e) => updateSettings({ halftone_mask_color: e.target.value })}
                          className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                        />
                        <span className="text-[11px] font-mono font-semibold text-on-surface uppercase">
                          {maskCustomColor}
                        </span>
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Art Rendering Style Tiles & Center Emblem Clarity */}
            {isHalftoneActive && (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-on-surface">{t("studio.halftone.renderMode")}</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {halftoneRenderModes.map((modeOpt) => {
                      const ModeIcon = modeOpt.Icon;
                      const isModeSelected = effectiveHalftoneMode === modeOpt.id;
                      return (
                        <button
                          key={modeOpt.id}
                          type="button"
                          aria-pressed={isModeSelected}
                          onClick={() => {
                            setHalftoneVerifyMsg(null);
                            updateSettings({
                              halftone_mode: modeOpt.id,
                              ...(settings.error_correction === "L" || settings.error_correction === "M"
                                ? { error_correction: "H" }
                                : {}),
                            });
                          }}
                          className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-2 transition-all ${
                            isModeSelected
                              ? "bg-primary/10 border-primary text-primary shadow-sm ring-1 ring-primary/30"
                              : "bg-white border-outline-variant text-on-surface hover:bg-surface-container"
                          }`}
                        >
                          <ModeIcon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span className="truncate">{modeOpt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-on-surface">{t("studio.halftone.emblemClarity")}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "textured" as const, Icon: Grip, label: t("studio.halftone.clarityTextured") },
                      { id: "soft_ghost" as const, Icon: CircleDot, label: t("studio.halftone.claritySoftGhost") },
                      { id: "clean_cutout" as const, Icon: Focus, label: t("studio.halftone.clarityCleanCutout") },
                    ].map((cOpt) => {
                      const ClarityIcon = cOpt.Icon;
                      return (
                        <button
                          key={cOpt.id}
                          type="button"
                          aria-pressed={emblemClarity === cOpt.id}
                          onClick={() => {
                            setHalftoneVerifyMsg(null);
                            updateSettings({ halftone_emblem_clarity: cOpt.id });
                          }}
                          className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                            emblemClarity === cOpt.id
                              ? "bg-primary/10 border-primary text-primary shadow-sm"
                              : "bg-white border-outline-variant text-on-surface hover:bg-surface-container"
                          }`}
                        >
                          <ClarityIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span className="truncate">{cOpt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Opacity & Legacy Blend Mode (only when Uploaded Photo is the active art source) */}
            {isPhotoOnlySource && (
              <div className="space-y-3 pt-2 border-t border-outline-variant/30">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <div className="text-xs font-semibold text-on-surface">{t("studio.effects.opacity")}</div>
                    <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">{settings.bg_image_opacity ?? 100}%</span>
                  </div>
                  <input name="halftone_bg_opacity" aria-label={t("studio.effects.opacity")}
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={settings.bg_image_opacity ?? 100}
                    onChange={(e) => updateSettings({ bg_image_opacity: parseInt(e.target.value) })}
                    className="w-full accent-primary h-2 bg-surface-container rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {effectiveHalftoneMode === "none" && (
                  <div className="pt-2 border-t border-outline-variant/30 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <div className="text-xs font-semibold text-on-surface">{t("studio.effects.blendMode")}</div>
                      <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md uppercase">
                        {settings.bg_blend_mode ?? "normal"}
                      </span>
                    </div>
                    <select
                      name="bg_blend_mode_select"
                      aria-label={t("studio.effects.blendMode")}
                      value={settings.bg_blend_mode ?? "normal"}
                      onChange={(e) => updateSettings({ bg_blend_mode: e.target.value as any })}
                      className="w-full p-2.5 bg-white border border-outline-variant rounded-xl text-xs font-medium text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all appearance-none"
                      style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24'%3E%3Cpath fill='%23666' d='m7 10 5 5 5-5z'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
                    >
                      <option value="normal">{t("studio.effects.blendNormal")}</option>
                      <option value="multiply">{t("studio.effects.blendMultiply")}</option>
                      <option value="screen">{t("studio.effects.blendScreen")}</option>
                      <option value="overlay">{t("studio.effects.blendOverlay")}</option>
                      <option value="soft_light">{t("studio.effects.blendSoftLight")}</option>
                    </select>
                  </div>
                )}
              </div>
            )}

    </>
  );
}
