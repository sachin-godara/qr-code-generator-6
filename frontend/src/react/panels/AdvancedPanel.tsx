import { useState, useEffect, useMemo } from "react";
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { Slider } from "@/components/ui/Slider";
import { ScannabilityAlert } from "@/components/ui/ScannabilityAlert";
import { useTranslation } from "@/i18n/useTranslation";
import { estimateNativeQRPixelSize } from "@/engines/clientQR";
import { verifyHalftoneScannability } from "@/services/qrApi";
import { useToast } from "@/hooks/useToast";
import { LOGO_ITEMS, PresetLogoPreview } from "@/components/previews/SvgIcons";
import { FONT_STYLES } from "@/data/options";

export function AdvancedPanel() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const { downloadSize, setDownloadSize } = useDownloadStore();
  const { setToast } = useToast();
  const nativeEstimate = useMemo(
    () =>
      estimateNativeQRPixelSize(
        settings.contentData || "https://example.com",
        settings.error_correction || "H",
        settings.quiet_zone ?? 4,
        settings.box_size ?? 10
      ),
    [settings.contentData, settings.error_correction, settings.quiet_zone, settings.box_size]
  );
  const [isVerifyingHalftone, setIsVerifyingHalftone] = useState(false);
  const [halftoneVerifyMsg, setHalftoneVerifyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [logoSearch, setLogoSearch] = useState("");
  const [showHalftoneAdvanced, setShowHalftoneAdvanced] = useState(false);

  const activePreset = settings.halftone_preset || "none";
  const settingsMaskType = settings.halftone_mask_type || "preset";
  const [artTab, setArtTab] = useState<"preset" | "logo" | "monogram" | "upload">(
    settingsMaskType === "logo" || settingsMaskType === "monogram" || settingsMaskType === "upload"
      ? settingsMaskType
      : (settings.bg_image && activePreset === "none" ? "upload" : "preset")
  );

  useEffect(() => {
    if (settings.halftone_mask_type && settings.halftone_mask_type !== "preset") {
      setArtTab(settings.halftone_mask_type);
    } else if (settings.bg_image && activePreset === "none") {
      setArtTab("upload");
    }
  }, [settings.halftone_mask_type, settings.bg_image, activePreset]);

  const activeLogoName = (settings.halftone_logo_name || "").trim();
  const activeMonogramText = (settings.halftone_monogram_text || "").trim();
  const hasLogoMask = settingsMaskType === "logo" && Boolean(activeLogoName) && activeLogoName !== "None";
  const hasMonogramMask = settingsMaskType === "monogram" && Boolean(activeMonogramText);
  const effectiveHalftoneMode:
    | "none"
    | "smooth"
    | "mosaic"
    | "variable_dots"
    | "liquid_fluid"
    | "glass_mosaic"
    | "duotone_etch" =
    (settings.halftone_mode === "none" || !settings.halftone_mode) &&
    (activePreset !== "none" || hasLogoMask || hasMonogramMask)
      ? "smooth"
      : (settings.halftone_mode || "none");
  const hasArtSource = Boolean(settings.bg_image) || activePreset !== "none" || hasLogoMask || hasMonogramMask;
  const isHalftoneActive = effectiveHalftoneMode !== "none";
  const preservedHalftoneMode = effectiveHalftoneMode === "none" ? "smooth" : effectiveHalftoneMode;
  const isPhotoOnlySource =
    Boolean(settings.bg_image) &&
    !hasLogoMask &&
    !hasMonogramMask &&
    (settingsMaskType === "upload" || activePreset === "none");
  const coreRatio = settings.halftone_core_ratio ?? 0.38;
  const maskStyle = settings.halftone_mask_style || "soft_card";
  const maskScale = settings.halftone_mask_scale ?? 1.0;
  const maskColorMode = settings.halftone_mask_color_mode || "brand";
  const maskCustomColor = settings.halftone_mask_color || "#6366f1";
  const emblemClarity = settings.halftone_emblem_clarity || "textured";
  const artBlur = settings.halftone_art_blur ?? 0;
  const artContrast = settings.halftone_art_contrast ?? 100;
  const artVignette = settings.halftone_vignette ?? 0;

  const logoCatalog = useMemo(() => {
    const q = logoSearch.trim().toLowerCase();
    return LOGO_ITEMS.filter(
      (item) =>
        item.id !== "None" &&
        (!q ||
          item.label.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q)))
    );
  }, [logoSearch]);

  const halftonePresets = [
    { id: "none", label: t("studio.halftone.presetNone"), icon: "block", swatch: "bg-surface-container text-on-surface-variant" },
    { id: "wifi_waves", label: t("studio.halftone.presetWifi"), icon: "wifi", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "map_pin", label: t("studio.halftone.presetMapPin"), icon: "location_on", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "prism_orbit", label: t("studio.halftone.presetPrism"), icon: "blur_circular", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "heart_pulse", label: t("studio.halftone.presetHeart"), icon: "favorite", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "star_burst", label: t("studio.halftone.presetStar"), icon: "star", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "play_crimson", label: t("studio.halftone.presetPlay"), icon: "play_arrow", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "vinyl_groove", label: t("studio.halftone.presetVinyl"), icon: "album", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "botanical_mist", label: t("studio.halftone.presetBotanical"), icon: "eco", swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
  ];

  const halftoneRenderModes = [
    { id: "smooth" as const, icon: "blur_on", label: t("studio.halftone.modeSmooth") },
    { id: "mosaic" as const, icon: "grid_view", label: t("studio.halftone.modeMosaic") },
    { id: "variable_dots" as const, icon: "grain", label: t("studio.halftone.modeVariableDots") },
    { id: "liquid_fluid" as const, icon: "water_drop", label: t("studio.halftone.modeLiquid") },
    { id: "glass_mosaic" as const, icon: "diamond", label: t("studio.halftone.modeGlassMosaic") },
    { id: "duotone_etch" as const, icon: "texture", label: t("studio.halftone.modeDuotone") },
  ];

  const activeModeLabel =
    effectiveHalftoneMode === "none"
      ? t("studio.halftone.modeOverlay")
      : halftoneRenderModes.find((m) => m.id === effectiveHalftoneMode)?.label || t("studio.halftone.modeSmooth");

  const renderMaskBackdropSchematic = (
    styleId: "soft_card" | "bold_badge" | "clean_glyph" | "contour_echo" | "sticker_pop" | "silhouette_glow" | "etched_aura"
  ) => {
    switch (styleId) {
      case "soft_card":
        return (
          <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
            <rect x="3" y="3" width="22" height="22" rx="6" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
            <circle cx="14" cy="14" r="5" fill="currentColor" fillOpacity="0.85" />
          </svg>
        );
      case "bold_badge":
        return (
          <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
            <rect x="3" y="3" width="22" height="22" rx="6" fill="currentColor" />
            <circle cx="14" cy="14" r="5" fill="#ffffff" />
          </svg>
        );
      case "clean_glyph":
        return (
          <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
            <path d="M5 9V5h4M19 5h4v4M23 19v4h-4M9 23H5v-4" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="14" cy="14" r="5.5" fill="currentColor" />
          </svg>
        );
      case "contour_echo":
        return (
          <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
            <circle cx="14" cy="14" r="10.5" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="2.5 2" />
            <circle cx="14" cy="14" r="7.5" fill="none" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.5" />
            <circle cx="14" cy="14" r="4" fill="currentColor" />
          </svg>
        );
      case "sticker_pop":
        return (
          <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
            <circle cx="16.5" cy="16.5" r="7.5" fill="currentColor" fillOpacity="0.38" />
            <circle cx="12.5" cy="12.5" r="7.2" fill="#ffffff" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.4" />
            <circle cx="12.5" cy="12.5" r="4.2" fill="currentColor" />
          </svg>
        );
      case "silhouette_glow":
        return (
          <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
            <circle cx="14" cy="14" r="11" fill="currentColor" fillOpacity="0.14" />
            <circle cx="14" cy="14" r="7.8" fill="currentColor" fillOpacity="0.32" />
            <circle cx="14" cy="14" r="4.3" fill="currentColor" />
          </svg>
        );
      case "etched_aura":
        return (
          <svg viewBox="0 0 28 28" className="w-6 h-6" aria-hidden="true">
            <path d="M8 20L20 8M5.5 16.5L16.5 5.5M11.5 22.5L22.5 11.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="14" cy="14" r="5.6" fill="#ffffff" />
            <circle cx="14" cy="14" r="4.2" fill="currentColor" />
          </svg>
        );
    }
  };

  const handleVerifyHalftone = async () => {
    setIsVerifyingHalftone(true);
    setHalftoneVerifyMsg(null);
    try {
      const res = await verifyHalftoneScannability({
        ...settings,
        halftone_mode: effectiveHalftoneMode,
      });
      const pct = Math.round(res.recommended_core_ratio * 100);
      if (res.decoded) {
        if (res.recommended_core_ratio > coreRatio + 0.005) {
          updateSettings({ halftone_core_ratio: res.recommended_core_ratio });
          const msg = t("studio.halftone.verifyAutoTuned", { pct });
          setHalftoneVerifyMsg({ ok: true, text: msg });
          setToast({ message: msg, icon: "verified" });
        } else {
          const msg = t("studio.halftone.verifyPass", { pct });
          setHalftoneVerifyMsg({ ok: true, text: msg });
          setToast({ message: msg, icon: "verified" });
        }
      } else {
        const msg = t("studio.halftone.verifyFail");
        setHalftoneVerifyMsg({ ok: false, text: msg });
        setToast({ message: msg, icon: "warning" });
      }
    } catch {
      const msg = t("studio.halftone.verifyError");
      setHalftoneVerifyMsg({ ok: false, text: msg });
      setToast({ message: msg, icon: "error" });
    } finally {
      setIsVerifyingHalftone(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Error Correction Level */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">shield</span>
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
            <span className="material-symbols-outlined text-primary text-[20px]">margin</span>
            {t("studio.advanced.quietZone")}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
            {settings.quiet_zone}
          </span>
        </div>

        <Slider min="0"
          max="10"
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
            <span className="material-symbols-outlined text-primary text-[20px]">grid_view</span>
            {t("studio.advanced.boxSize", {}, "Module Size (Resolution)")}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg shrink-0">
            {settings.box_size ?? 10}px · {nativeEstimate.nativePx}×{nativeEstimate.nativePx}px
          </span>
        </div>

        <Slider min="1"
          max="30"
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

      {/* Background Image & Halftone Art Controls */}
      <div className="space-y-4 border-t border-outline-variant pt-6">
        <div className="flex justify-between items-center gap-2">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-primary text-[20px] shrink-0">image</span>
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
              <span className="material-symbols-outlined text-[14px]">restart_alt</span>
              <span>{t("studio.halftone.clearArt")}</span>
            </button>
          )}
        </div>

        {/* 4-Source Artwork Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-surface-container p-1 rounded-xl border border-outline-variant/40">
          {[
            { id: "preset" as const, icon: "auto_awesome", label: t("studio.halftone.sourcePreset") },
            { id: "logo" as const, icon: "interests", label: t("studio.halftone.sourceLogo") },
            { id: "monogram" as const, icon: "match_case", label: t("studio.halftone.sourceMonogram") },
            { id: "upload" as const, icon: "cloud_upload", label: t("studio.halftone.sourceUpload") },
          ].map((tab) => {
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
                <span className="material-symbols-outlined text-[15px]">{tab.icon}</span>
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
                      <span className="material-symbols-outlined text-[15px]">{preset.icon}</span>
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
                <span className="material-symbols-outlined text-[15px] text-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  search
                </span>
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
                    <span className="material-symbols-outlined text-[14px] block">close</span>
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 max-h-48 overflow-y-auto p-1.5 rounded-xl border border-outline-variant/40 bg-surface">
              {logoCatalog.length === 0 ? (
                <div className="col-span-full py-6 flex flex-col items-center justify-center text-center gap-1.5 text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px] opacity-60">search_off</span>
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
                  className="w-12 h-12 rounded-xl object-cover border border-outline-variant shadow-sm shrink-0 bg-white"
                />
              )}
              <div className="flex-1 border border-outline-variant rounded-xl bg-surface hover:bg-surface-container transition-colors relative h-12 flex items-center justify-center overflow-hidden">
                <input name="input_field_31fcdcb5" aria-label={t("studio.advanced.uploadBackground")}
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
                  <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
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

        {hasArtSource && (
          <div className="mt-3 bg-surface-container rounded-xl p-3.5 border border-outline-variant/30 shadow-sm space-y-4">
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
                          <span className="material-symbols-outlined text-[16px] shrink-0">{modeOpt.icon}</span>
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
                      { id: "textured" as const, icon: "grain", label: t("studio.halftone.clarityTextured") },
                      { id: "soft_ghost" as const, icon: "lens_blur", label: t("studio.halftone.claritySoftGhost") },
                      { id: "clean_cutout" as const, icon: "filter_center_focus", label: t("studio.halftone.clarityCleanCutout") },
                    ].map((cOpt) => (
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
                        <span className="material-symbols-outlined text-[15px] shrink-0">{cOpt.icon}</span>
                        <span className="truncate">{cOpt.label}</span>
                      </button>
                    ))}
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
                  <input name="input_field_561c5cfb" aria-label={t("studio.effects.opacity")}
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
                        <span className="material-symbols-outlined text-primary text-[16px]">tune</span>
                        <span>{t("studio.halftone.fineTuningTitle")}</span>
                        {fineTuningCount > 0 && (
                          <span className="text-[10px] font-mono bg-primary/15 text-primary px-1.5 py-0.5 rounded-full">
                            {fineTuningCount}
                          </span>
                        )}
                      </span>
                      <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                        {showHalftoneAdvanced ? "expand_less" : "expand_more"}
                      </span>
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
                      <span className="material-symbols-outlined text-[17px]">
                        {isVerifyingHalftone ? "hourglass_top" : "qr_code_scanner"}
                      </span>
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
                        <span className="material-symbols-outlined text-[16px] shrink-0">
                          {halftoneVerifyMsg.ok ? "check_circle" : "warning"}
                        </span>
                        <span>{halftoneVerifyMsg.text}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
