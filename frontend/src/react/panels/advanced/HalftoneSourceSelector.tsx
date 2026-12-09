import React from 'react';
import {
  Image,
  RotateCcw,
  Search,
  SearchX,
  Shapes,
  Sparkles,
  Type,
  Upload,
  X,
  type LucideIcon,
} from 'lucide-react';
import { LOGO_ITEMS, PresetLogoPreview } from '@/components/previews/SvgIcons';
import { FONT_STYLES } from '@/data/options';
import type { QRSettings } from '@/types/qr';

interface HalftoneSourceSelectorProps {
  t: (key: string, params?: Record<string, any>, fallback?: string) => string;
  settings: QRSettings;
  updateSettings: (updates: Partial<QRSettings>) => void;
  hasArtSource: boolean;
  activeModeLabel: string;
  artTab: 'preset' | 'logo' | 'monogram' | 'upload';
  setArtTab: (tab: 'preset' | 'logo' | 'monogram' | 'upload') => void;
  activePreset: string;
  activeLogoName: string;
  activeMonogramText: string;
  hasLogoMask: boolean;
  hasMonogramMask: boolean;
  isPhotoOnlySource: boolean;
  settingsMaskType: NonNullable<QRSettings['halftone_mask_type']>;
  maskColorMode: NonNullable<QRSettings['halftone_mask_color_mode']>;
  maskCustomColor: string;
  isHalftoneActive: boolean;
  preservedHalftoneMode: Exclude<NonNullable<QRSettings['halftone_mode']>, 'none'>;
  logoSearch: string;
  setLogoSearch: (q: string) => void;
  logoCatalog: typeof LOGO_ITEMS;
  halftonePresets: Array<{ id: string; label: string; Icon: LucideIcon; swatch: string }>;
  setHalftoneVerifyMsg: (msg: { ok: boolean; text: string } | null) => void;
}

export function HalftoneSourceSelector({
  t,
  settings,
  updateSettings,
  hasArtSource,
  activeModeLabel,
  artTab,
  setArtTab,
  activePreset,
  activeLogoName,
  activeMonogramText,
  hasLogoMask,
  hasMonogramMask,
  isPhotoOnlySource,
  settingsMaskType,
  maskColorMode,
  maskCustomColor,
  isHalftoneActive,
  preservedHalftoneMode,
  logoSearch,
  setLogoSearch,
  logoCatalog,
  halftonePresets,
  setHalftoneVerifyMsg,
}: HalftoneSourceSelectorProps) {
  return (
    <>
        <div className="flex justify-between items-center gap-2">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2 min-w-0">
            <Image className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">{t("studio.halftone.sectionTitle")}</span>
            {hasArtSource && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0 hidden sm:inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                {activeModeLabel}
              </span>
            )}
          </div>
          {hasArtSource && (
            <button
              type="button"
              title={t("studio.halftone.disableArt")}
              aria-label={t("studio.halftone.disableArt")}
              onClick={() => {
                setHalftoneVerifyMsg(null);
                updateSettings({
                  bg_image: null,
                  bg_image_opacity: 100,
                  halftone_mode: "none",
                  halftone_preset: "none",
                  halftone_mask_type: "preset",
                  halftone_emblem_clarity: "textured",
                  halftone_bleed_quiet_zone: true,
                  halftone_mask_scale: 1.0,
                  halftone_art_blur: 0,
                  halftone_art_contrast: 100,
                  halftone_vignette: 0,
                });
                setArtTab("preset");
              }}
              className="text-xs font-semibold text-error bg-error/5 hover:bg-error/15 border border-error/20 px-2.5 py-1 rounded-lg transition-colors shrink-0 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.halftone.clearArt")}</span>
            </button>
          )}
        </div>

        {/* 4-Source Artwork Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-surface-container p-1 rounded-xl border border-outline-variant/40">
          {[
            { id: "preset" as const, Icon: Sparkles, label: t("studio.halftone.sourcePreset") },
            { id: "logo" as const, Icon: Shapes, label: t("studio.halftone.sourceLogo") },
            { id: "monogram" as const, Icon: Type, label: t("studio.halftone.sourceMonogram") },
            { id: "upload" as const, Icon: Upload, label: t("studio.halftone.sourceUpload") },
          ].map((tab) => {
            const TabSrcIcon = tab.Icon;
            const isTabSelected = artTab === tab.id;
            const isTabActive =
              (tab.id === "preset" && activePreset !== "none" && settingsMaskType === "preset") ||
              (tab.id === "logo" && hasLogoMask) ||
              (tab.id === "monogram" && hasMonogramMask) ||
              (tab.id === "upload" && isPhotoOnlySource);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setArtTab(tab.id)}
                className={`py-2 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all relative ${
                  isTabSelected
                    ? "bg-white text-primary shadow-sm border border-primary/20"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-white/60"
                }`}
              >
                <TabSrcIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
                {isTabActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Built-in Halftone Art Presets */}
        {artTab === "preset" && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-on-surface-variant">{t("studio.halftone.artPresets")}</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {halftonePresets.map((preset) => {
                const PresetIcon = preset.Icon;
                const selected = settingsMaskType === "preset" && activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setHalftoneVerifyMsg(null);
                      if (preset.id === "none") {
                        updateSettings({
                          halftone_mask_type: settings.bg_image ? "upload" : "preset",
                          halftone_preset: "none",
                          ...(!settings.bg_image ? { halftone_mode: "none" } : {}),
                        });
                      } else {
                        updateSettings({
                          halftone_mask_type: "preset",
                          halftone_preset: preset.id,
                          halftone_mode: preservedHalftoneMode,
                          ...(settings.error_correction === "L" || settings.error_correction === "M"
                            ? { error_correction: "H" }
                            : {}),
                        });
                      }
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                      selected
                        ? "bg-primary/10 border-primary text-primary shadow-sm ring-1 ring-primary/30"
                        : "bg-white border-outline-variant text-on-surface hover:bg-surface-container-highest"
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${preset.swatch}`}>
                      <PresetIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Any-Logo SVG Mask Picker */}
        {artTab === "logo" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-semibold text-on-surface-variant truncate">{t("studio.halftone.logoMaskLabel")}</span>
                {hasLogoMask && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 truncate max-w-[110px]">
                    {activeLogoName}
                  </span>
                )}
              </div>
              <div className="relative w-44">
                <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
                <input
                  type="text"
                  value={logoSearch}
                  onChange={(e) => setLogoSearch(e.target.value)}
                  placeholder={t("studio.halftone.searchLogos")}
                  aria-label={t("studio.halftone.searchLogos")}
                  className="w-full pl-8 pr-7 py-1 text-xs rounded-lg border border-outline-variant bg-white text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                {logoSearch && (
                  <button
                    type="button"
                    onClick={() => setLogoSearch("")}
                    aria-label={t("studio.halftone.clearSearch")}
                    title={t("studio.halftone.clearSearch")}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-0.5 rounded-full hover:bg-surface-container"
                  >
                    <X className="w-3.5 h-3.5 block" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 max-h-48 overflow-y-auto p-1.5 rounded-xl border border-outline-variant/40 bg-surface">
              {logoCatalog.length === 0 ? (
                <div className="col-span-full py-6 flex flex-col items-center justify-center text-center gap-1.5 text-on-surface-variant">
                  <SearchX className="w-6 h-6 opacity-60" strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-xs font-medium">{t("studio.halftone.noMatchingLogos")}</span>
                  <button
                    type="button"
                    onClick={() => setLogoSearch("")}
                    className="text-[11px] font-bold text-primary hover:underline mt-0.5"
                  >
                    {t("studio.halftone.resetSearch")}
                  </button>
                </div>
              ) : (
                logoCatalog.map((item) => {
                  const isSelected = hasLogoMask && activeLogoName.toLowerCase() === item.id.toLowerCase();
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setHalftoneVerifyMsg(null);
                        updateSettings({
                          halftone_mask_type: "logo",
                          halftone_logo_name: item.id,
                          halftone_mode: preservedHalftoneMode,
                          ...(settings.error_correction === "L" || settings.error_correction === "M"
                            ? { error_correction: "H" }
                            : {}),
                        });
                      }}
                      className={`group p-1.5 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-all ${
                        isSelected
                          ? "bg-primary/10 border-primary ring-1 ring-primary shadow-sm"
                          : "bg-white border-outline-variant/50 hover:border-primary/40 hover:bg-surface-container-highest"
                      }`}
                    >
                      <PresetLogoPreview
                        name={item.id}
                        colorMode={maskColorMode === "custom" ? "custom" : "default"}
                        customColor={maskCustomColor}
                        iconStyle="glyph"
                        cardShape="None"
                        size="w-7 h-7"
                      />
                      <span className="text-[10px] font-medium text-on-surface truncate w-full text-center">
                        {item.label}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Initials / Monogram Mask */}
        {artTab === "monogram" && (
          <div className="bg-surface p-3 rounded-xl border border-outline-variant/40 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="shrink-0 flex sm:flex-col items-center justify-center gap-1.5">
              <div
                className={`w-16 h-16 rounded-2xl border border-outline-variant/60 bg-white shadow-inner flex items-center justify-center text-xl font-extrabold tracking-tight select-none ${
                  (settings.halftone_monogram_font || "").toLowerCase().includes("mono")
                    ? "font-mono"
                    : (settings.halftone_monogram_font || "").toLowerCase().includes("serif") || (settings.halftone_monogram_font || "").toLowerCase().includes("playfair")
                      ? "font-serif"
                      : "font-sans"
                }`}
                style={{
                  color:
                    maskColorMode === "match_dots"
                      ? settings.dots_color
                      : maskCustomColor,
                }}
              >
                {(settings.halftone_monogram_text || t("studio.halftone.monogramPlaceholder")).slice(0, 3)}
              </div>
              <span className="text-[10px] font-medium text-on-surface-variant">{t("studio.halftone.monogramPreview")}</span>
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="halftone-monogram-input" className="text-xs font-semibold text-on-surface block">
                  {t("studio.halftone.monogramLabel")}
                </label>
                <input
                  id="halftone-monogram-input"
                  type="text"
                  maxLength={3}
                  value={settings.halftone_monogram_text || ""}
                  placeholder={t("studio.halftone.monogramPlaceholder")}
                  onChange={(e) => {
                    const val = e.target.value.slice(0, 3);
                    setHalftoneVerifyMsg(null);
                    updateSettings({
                      halftone_monogram_text: val,
                      ...(val.trim()
                        ? {
                            halftone_mask_type: "monogram",
                            halftone_mode: preservedHalftoneMode,
                            ...(settings.error_correction === "L" || settings.error_correction === "M"
                              ? { error_correction: "H" }
                              : {}),
                          }
                        : {}),
                    });
                  }}
                  className="w-full px-3 py-2 text-base font-bold tracking-widest text-center rounded-xl border border-outline-variant bg-white text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <p className="text-[11px] text-on-surface-variant">{t("studio.halftone.monogramHint")}</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="halftone-monogram-font" className="text-xs font-semibold text-on-surface block">
                  {t("studio.halftone.monogramFont")}
                </label>
                <select
                  id="halftone-monogram-font"
                  value={settings.halftone_monogram_font || "Outfit (Modern)"}
                  onChange={(e) => {
                    setHalftoneVerifyMsg(null);
                    updateSettings({
                      halftone_monogram_font: e.target.value,
                      ...(activeMonogramText ? { halftone_mask_type: "monogram" } : {}),
                    });
                  }}
                  className="w-full p-2.5 bg-white border border-outline-variant rounded-xl text-xs font-medium text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                >
                  {FONT_STYLES.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Upload Custom Photo */}
        {artTab === "upload" && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              {settings.bg_image && (
                <img
                  src={settings.bg_image}
                  alt={t("studio.halftone.uploadedPreview")}
                  width={48}
                  height={48}
                  className="w-12 h-12 rounded-xl object-cover border border-outline-variant shadow-sm shrink-0 bg-white"
                />
              )}
              <div className="flex-1 border border-outline-variant rounded-xl bg-surface hover:bg-surface-container transition-colors relative h-12 flex items-center justify-center overflow-hidden">
                <input name="halftone_bg_upload" aria-label={t("studio.advanced.uploadBackground")}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        setHalftoneVerifyMsg(null);
                        updateSettings({
                          bg_image: ev.target?.result as string,
                          bg_image_opacity: 100,
                          halftone_mask_type: "upload",
                        });
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <span className="text-sm font-bold text-on-surface flex items-center gap-2">
                  <Upload className="w-[17px] h-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {settings.bg_image ? t("studio.advanced.changeBackground") : t("studio.advanced.uploadBackground")}
                </span>
              </div>
              {settings.bg_image && (
                <button
                  type="button"
                  onClick={() => {
                    setHalftoneVerifyMsg(null);
                    updateSettings({
                      bg_image: null,
                      bg_image_opacity: 100,
                      ...(settingsMaskType === "upload" ? { halftone_mask_type: "preset", ...(activePreset === "none" ? { halftone_mode: "none" } : {}) } : {}),
                    });
                  }}
                  className="px-3 h-12 rounded-xl border border-error/30 text-xs font-semibold text-error hover:bg-error/10 transition-colors shrink-0"
                >
                  {t("studio.advanced.removeImage")}
                </button>
              )}
            </div>

            {isPhotoOnlySource && (
              <div className="flex items-center justify-between gap-2 bg-surface px-3 py-2 rounded-xl border border-outline-variant/40">
                <span className="text-xs font-semibold text-on-surface-variant">{t("studio.halftone.photoDisplayMode")}</span>
                <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-outline-variant/40">
                  <button
                    type="button"
                    aria-pressed={!isHalftoneActive}
                    onClick={() => {
                      setHalftoneVerifyMsg(null);
                      updateSettings({ halftone_mode: "none" });
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                      !isHalftoneActive
                        ? "bg-white text-primary shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {t("studio.halftone.modeOverlay")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={isHalftoneActive}
                    onClick={() => {
                      setHalftoneVerifyMsg(null);
                      updateSettings({
                        halftone_mode: preservedHalftoneMode,
                        ...(settings.error_correction === "L" || settings.error_correction === "M"
                          ? { error_correction: "H" }
                          : {}),
                      });
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                      isHalftoneActive
                        ? "bg-white text-primary shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {t("studio.halftone.modeHalftoneArt")}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
    </>
  );
}
