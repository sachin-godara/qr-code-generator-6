import { useState, useEffect, useMemo } from "react";
import {
  Ban,
  CircleDot,
  Disc3,
  Droplets,
  Gem,
  Grid2x2,
  Grip,
  HeartPulse,
  Layers,
  Leaf,
  MapPin,
  Orbit,
  Play,
  Star,
  Wifi,
} from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useTranslation } from "@/i18n/useTranslation";
import { estimateNativeQRPixelSize } from "@/engines/clientQR";
import { verifyHalftoneScannability } from "@/services/qrApi";
import { useToast } from "@/hooks/useToast";
import { LOGO_ITEMS } from "@/components/previews/SvgIcons";
import { TechnicalQRControls } from "./advanced/TechnicalQRControls";
import { HalftoneSourceSelector } from "./advanced/HalftoneSourceSelector";
import { HalftoneMaskAndStyleControls } from "./advanced/HalftoneMaskAndStyleControls";
import { HalftoneFineTuningDrawer } from "./advanced/HalftoneFineTuningDrawer";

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
    { id: "none", label: t("studio.halftone.presetNone"), Icon: Ban, swatch: "bg-surface-container text-on-surface-variant" },
    { id: "wifi_waves", label: t("studio.halftone.presetWifi"), Icon: Wifi, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "map_pin", label: t("studio.halftone.presetMapPin"), Icon: MapPin, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "prism_orbit", label: t("studio.halftone.presetPrism"), Icon: Orbit, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "heart_pulse", label: t("studio.halftone.presetHeart"), Icon: HeartPulse, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "star_burst", label: t("studio.halftone.presetStar"), Icon: Star, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "play_crimson", label: t("studio.halftone.presetPlay"), Icon: Play, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "vinyl_groove", label: t("studio.halftone.presetVinyl"), Icon: Disc3, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
    { id: "botanical_mist", label: t("studio.halftone.presetBotanical"), Icon: Leaf, swatch: "bg-surface-container-low border border-outline-variant/60 text-on-surface" },
  ];

  const halftoneRenderModes = [
    { id: "smooth" as const, Icon: CircleDot, label: t("studio.halftone.modeSmooth") },
    { id: "mosaic" as const, Icon: Grid2x2, label: t("studio.halftone.modeMosaic") },
    { id: "variable_dots" as const, Icon: Grip, label: t("studio.halftone.modeVariableDots") },
    { id: "liquid_fluid" as const, Icon: Droplets, label: t("studio.halftone.modeLiquid") },
    { id: "glass_mosaic" as const, Icon: Gem, label: t("studio.halftone.modeGlassMosaic") },
    { id: "duotone_etch" as const, Icon: Layers, label: t("studio.halftone.modeDuotone") },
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
      <TechnicalQRControls
        t={t}
        settings={settings}
        updateSettings={updateSettings}
        downloadSize={downloadSize}
        setDownloadSize={setDownloadSize}
        nativeEstimate={nativeEstimate}
      />

      {/* Background Image & Halftone Art Controls */}
      <div className="space-y-4 border-t border-outline-variant pt-6">
        <HalftoneSourceSelector
          t={t}
          settings={settings}
          updateSettings={updateSettings}
          hasArtSource={hasArtSource}
          activeModeLabel={activeModeLabel}
          artTab={artTab}
          setArtTab={setArtTab}
          activePreset={activePreset}
          activeLogoName={activeLogoName}
          activeMonogramText={activeMonogramText}
          hasLogoMask={hasLogoMask}
          hasMonogramMask={hasMonogramMask}
          isPhotoOnlySource={isPhotoOnlySource}
          settingsMaskType={settingsMaskType}
          maskColorMode={maskColorMode}
          maskCustomColor={maskCustomColor}
          isHalftoneActive={isHalftoneActive}
          preservedHalftoneMode={preservedHalftoneMode}
          logoSearch={logoSearch}
          setLogoSearch={setLogoSearch}
          logoCatalog={logoCatalog}
          halftonePresets={halftonePresets}
          setHalftoneVerifyMsg={setHalftoneVerifyMsg}
        />

        {hasArtSource && (
          <div className="mt-3 bg-surface-container rounded-xl p-3.5 border border-outline-variant/30 shadow-sm space-y-4">
            <HalftoneMaskAndStyleControls
              t={t}
              settings={settings}
              updateSettings={updateSettings}
              hasLogoMask={hasLogoMask}
              hasMonogramMask={hasMonogramMask}
              maskStyle={maskStyle}
              maskScale={maskScale}
              maskColorMode={maskColorMode}
              maskCustomColor={maskCustomColor}
              isHalftoneActive={isHalftoneActive}
              isPhotoOnlySource={isPhotoOnlySource}
              effectiveHalftoneMode={effectiveHalftoneMode}
              emblemClarity={emblemClarity}
              halftoneRenderModes={halftoneRenderModes}
              renderMaskBackdropSchematic={renderMaskBackdropSchematic}
              setHalftoneVerifyMsg={setHalftoneVerifyMsg}
            />
            <HalftoneFineTuningDrawer
              t={t}
              settings={settings}
              updateSettings={updateSettings}
              isHalftoneActive={isHalftoneActive}
              effectiveHalftoneMode={effectiveHalftoneMode}
              coreRatio={coreRatio}
              artBlur={artBlur}
              artContrast={artContrast}
              artVignette={artVignette}
              showHalftoneAdvanced={showHalftoneAdvanced}
              setShowHalftoneAdvanced={setShowHalftoneAdvanced}
              isVerifyingHalftone={isVerifyingHalftone}
              halftoneVerifyMsg={halftoneVerifyMsg}
              setHalftoneVerifyMsg={setHalftoneVerifyMsg}
              handleVerifyHalftone={handleVerifyHalftone}
            />
          </div>
        )}
      </div>
    </div>
  );
}
