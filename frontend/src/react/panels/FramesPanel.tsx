import { useEffect, useState } from "react";
import { Type } from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { Slider } from "@/components/ui/Slider";
import { StylePreviewCard } from "@/components/previews/StylePreviewCard";
import { FRAME_STYLES, TEXT_STYLES, SILHOUETTE_STYLES } from "@/data/options";
import { SILHOUETTE_SPECS, type SilhouetteCategory } from "@/engines/clientQR/silhouetteData";
import {
  REALWORLD_DEFAULT_CTAS,
  REALWORLD_FRAME_CATEGORIES,
  type RealworldCategory,
} from "@/engines/clientQR/frames/realworldFrames";
import {
  ICONIC_DEFAULT_CTAS,
  ICONIC_STYLE_TO_CATEGORY,
  type IconicCategory,
} from "@/engines/clientQR/frames/iconicSilhouetteFrames";
import { PremiumFontSelect } from "@/components/ui/PremiumFontSelect";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Switch } from "@/components/ui/Switch";
import { useTranslation } from "@/i18n/useTranslation";
import { ensureStudioFontsLoaded } from "@/utils/loadStudioFonts";

const SILHOUETTE_COMPATIBLE_TEXT_STYLES = new Set([
  "none",
  "floating_pill",
  "top_pill",
  "floating_badge",
  "ribbon_banner",
]);

const SILHOUETTE_CATEGORIES: ReadonlyArray<{
  id: "all" | SilhouetteCategory;
  key: string;
  fallback: string;
}> = [
  { id: "all", key: "studio.silhouettes.catAll", fallback: "All" },
  { id: "social", key: "studio.silhouettes.catSocial", fallback: "Social" },
  { id: "food", key: "studio.silhouettes.catFood", fallback: "Food & Drink" },
  { id: "retail", key: "studio.silhouettes.catRetail", fallback: "Retail" },
  { id: "nature", key: "studio.silhouettes.catNature", fallback: "Nature" },
  { id: "places", key: "studio.silhouettes.catPlaces", fallback: "Places" },
  { id: "badges", key: "studio.silhouettes.catBadges", fallback: "Badges" },
];

const ALL_DEFAULT_CTAS: Record<string, string> = {
  ...REALWORLD_DEFAULT_CTAS,
  ...ICONIC_DEFAULT_CTAS,
};

type TextFrameFilter = "all" | "classic" | RealworldCategory | IconicCategory;

const TEXT_FRAME_CATEGORIES: ReadonlyArray<{
  id: TextFrameFilter;
  key: string;
  fallback: string;
}> = [
  { id: "all", key: "studio.frames.catAll", fallback: "All" },
  { id: "retail", key: "studio.frames.catRetail", fallback: "Retail & Pay" },
  { id: "hospitality", key: "studio.frames.catHospitality", fallback: "Hospitality" },
  { id: "events", key: "studio.frames.catEvents", fallback: "Events" },
  { id: "business", key: "studio.frames.catBusiness", fallback: "Business" },
  { id: "signage", key: "studio.frames.catSignage", fallback: "Signage" },
  { id: "packaging", key: "studio.frames.catPackaging", fallback: "Packaging" },
  { id: "minimal", key: "studio.frames.catMinimal", fallback: "Minimal" },
  { id: "culinary", key: "studio.frames.catCulinary", fallback: "Culinary" },
  { id: "travel", key: "studio.frames.catTravel", fallback: "Travel" },
  { id: "fashion", key: "studio.frames.catFashion", fallback: "Fashion" },
  { id: "media", key: "studio.frames.catMedia", fallback: "Media" },
  { id: "tech", key: "studio.frames.catTech", fallback: "Tech" },
  { id: "wellness", key: "studio.frames.catWellness", fallback: "Wellness" },
  { id: "editorial", key: "studio.frames.catEditorial", fallback: "Editorial" },
  { id: "classic", key: "studio.frames.catClassic", fallback: "Classic" },
];

const fontStyles = [
  "Outfit (Modern)",
  "Playfair Display (Elegant)",
  "Courier Prime (Retro)",
  "Montserrat (Geometric)",
  "Roboto (Clean)",
  "Lora (Serif)",
  "Poppins (Friendly)",
  "Space Grotesk (Tech)",
  "Cinzel (Classic)",
  "Dancing Script (Cursive)",
  "Fira Code (Monospace)",
  "Oswald (Bold Condensed)"
];

export function FramesPanel() {
  const { t, dict } = useTranslation();
  const { settings, updateSettings } = useQRStore();

  useEffect(() => {
    ensureStudioFontsLoaded();
  }, []);

  const ctaSuggestions: string[] = (dict?.studio as any)?.ctaSuggestions || [
    "SCAN ME",
    "CONNECT TO WIFI",
    "VIEW MENU",
    "VISIT WEBSITE",
    "SAVE CONTACT",
    "GET TICKET",
    "FOLLOW US"
  ];

  const [silCategory, setSilCategory] = useState<"all" | SilhouetteCategory>("all");
  const [showAllSilhouettes, setShowAllSilhouettes] = useState(false);
  const [textCategory, setTextCategory] = useState<TextFrameFilter>("all");
  const [showAllTextFrames, setShowAllTextFrames] = useState(false);

  const visibleTextStyles = TEXT_STYLES.filter((style) => {
    if (style === "none") return true;
    if (textCategory === "all") return true;
    const cat = REALWORLD_FRAME_CATEGORIES[style] || ICONIC_STYLE_TO_CATEGORY[style];
    if (textCategory === "classic") return !cat;
    return cat === textCategory;
  });
  const textStyleCount = Math.max(0, visibleTextStyles.length - 1);

  const activeSilhouette = settings.silhouette_style || "none";
  const hasSilhouette = activeSilhouette !== "none";
  const activeSilSpec = hasSilhouette ? SILHOUETTE_SPECS[activeSilhouette] : undefined;
  const silColorMode = settings.silhouette_color_mode || "match_dots";
  const silDensityPct = Math.round((settings.silhouette_density ?? 0.48) * 100);
  const silSurface = settings.silhouette_surface || "clean";
  const silFauxScale = settings.silhouette_faux_scale || "auto";
  const silOutlineWeight = settings.silhouette_outline_weight || "medium";
  const outlineEnabled = (settings.silhouette_outline ?? true) && (activeSilSpec?.outlineByDefault ?? true);

  const visibleSilhouettes = SILHOUETTE_STYLES.filter((style) => {
    if (style === "none") return true;
    if (silCategory === "all") return true;
    return SILHOUETTE_SPECS[style]?.category === silCategory;
  });
  const shapeCount = Math.max(0, visibleSilhouettes.length - 1);

  return (
    <div className="space-y-6">
      {/* Silhouette Camouflage (Shape-Morph) Section */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="section-label block">{t("studio.silhouettes.sectionTitle", {}, "Shape-Morph Silhouettes")}</div>
            <span className="text-[11px] font-mono text-on-surface-variant">
              {t("studio.silhouettes.badge", {}, "Camouflage Fill")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAllSilhouettes((prev) => !prev)}
            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            {showAllSilhouettes
              ? t("studio.silhouettes.collapseStrip", {}, "Compact strip")
              : t("studio.silhouettes.expandAll", { count: shapeCount }, `Show all (${shapeCount})`)}
          </button>
        </div>

        {/* Category tabs */}
        <UnderlineTabs
          scrollable
          activeId={silCategory}
          onChange={(catId) => setSilCategory(catId)}
          tabs={SILHOUETTE_CATEGORIES.map((cat) => ({
            id: cat.id,
            label: t(cat.key, {}, cat.fallback),
          }))}
        />

        <div
          className={
            showAllSilhouettes
              ? "grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 px-1 pt-2 pb-2"
              : "flex overflow-x-auto gap-3.5 px-3.5 pt-3.5 pb-3 custom-scrollbar snap-x scroll-smooth scroll-pl-3.5"
          }
        >
          {visibleSilhouettes.map((style) => (
            <div
              key={style}
              className={showAllSilhouettes ? "p-0.5" : "w-[88px] sm:w-[98px] shrink-0 snap-start p-0.5"}
            >
              <StylePreviewCard
                title={style}
                isSelected={activeSilhouette === style}
                onClick={() => {
                  const keepCta = SILHOUETTE_COMPATIBLE_TEXT_STYLES.has(settings.text_style || "none");
                  updateSettings({
                    silhouette_style: style as any,
                    ...(style !== "none" ? { frame_style: "none" } : {}),
                    ...(style !== "none" && !keepCta ? { text_style: "none" } : {}),
                  });
                }}
              >
                <img
                  src={`/previews/silhouettes/${style}.png?v=2`}
                  alt={`${style.replace(/_/g, " ")} silhouette frame`}
                  loading="lazy"
                  width={64}
                  height={64}
                  className="w-[74%] h-[74%] object-contain"
                />
              </StylePreviewCard>
            </div>
          ))}
        </div>

        {hasSilhouette && (
          <div className="space-y-4 p-4 rounded-lg bg-surface-container-low/50 border border-outline-variant">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-on-surface">
                {t("studio.silhouettes.colorMode", {}, "Outer Dot Palette")}
              </div>
              <SegmentedControl
                value={silColorMode}
                onChange={(modeId) => updateSettings({ silhouette_color_mode: modeId })}
                options={[
                  { id: "match_dots", label: t("studio.silhouettes.paletteMatchDots", {}, "Match Dots") },
                  { id: "custom", label: t("studio.silhouettes.paletteCustom", {}, "Custom Color") },
                  { id: "match_frame", label: t("studio.silhouettes.paletteMatchFrame", {}, "Frame Color") },
                ]}
              />
            </div>

            {silColorMode === "custom" && (
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-semibold text-on-surface">
                  {t("studio.silhouettes.customColor", {}, "Silhouette Accent")}
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    name="silhouette_accent_color"
                    aria-label={t("studio.silhouettes.customColor", {}, "Silhouette Accent")}
                    type="color"
                    value={settings.silhouette_color || "#111111"}
                    onChange={(e) => updateSettings({ silhouette_color: e.target.value })}
                    className="w-9 h-9 rounded-md cursor-pointer border border-outline-variant"
                  />
                  <span className="text-xs font-mono text-on-surface-variant uppercase">
                    {settings.silhouette_color || "#111111"}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-on-surface">
                  {t("studio.silhouettes.surfaceMode", {}, "Card Surface")}
                </div>
                <SegmentedControl
                  value={silSurface}
                  onChange={(surfId) => updateSettings({ silhouette_surface: surfId })}
                  options={[
                    { id: "clean", label: t("studio.silhouettes.surfaceClean", {}, "Clean") },
                    { id: "tinted", label: t("studio.silhouettes.surfaceTinted", {}, "Tinted") },
                    { id: "sticker", label: t("studio.silhouettes.surfaceSticker", {}, "Sticker") },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-on-surface">
                  {t("studio.silhouettes.fauxScale", {}, "Faux Dot Scale")}
                </div>
                <SegmentedControl
                  value={silFauxScale}
                  onChange={(scaleId) => updateSettings({ silhouette_faux_scale: scaleId })}
                  options={[
                    { id: "auto", label: t("studio.silhouettes.scaleAuto", {}, "Auto") },
                    { id: "fine", label: t("studio.silhouettes.scaleFine", {}, "Fine") },
                    { id: "bold", label: t("studio.silhouettes.scaleBold", {}, "Bold") },
                  ]}
                />
              </div>
            </div>

            {activeSilSpec?.outlineByDefault === false ? (
              <div className="text-xs text-on-surface-variant italic">
                {t("studio.silhouettes.outlineNotAvailable", {}, "Soft feathered silhouette (no border)")}
              </div>
            ) : (
              <div className="space-y-2.5">
                <Switch
                  checked={outlineEnabled}
                  onChange={() => updateSettings({ silhouette_outline: !(settings.silhouette_outline ?? true) })}
                  label={t("studio.silhouettes.outlineToggle", {}, "Outer Contour Outline")}
                  description={t("studio.silhouettes.outlineHint", {}, "Crisp vector stroke defining the outer silhouette boundary")}
                />

                {outlineEnabled && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="text-xs font-semibold text-on-surface">
                      {t("studio.silhouettes.outlineWeight", {}, "Outline Weight")}
                    </div>
                    <SegmentedControl
                      fullWidth={false}
                      className="w-44"
                      value={silOutlineWeight}
                      onChange={(wId) => updateSettings({ silhouette_outline_weight: wId })}
                      options={[
                        { id: "thin", label: t("studio.silhouettes.weightThin", {}, "Thin") },
                        { id: "medium", label: t("studio.silhouettes.weightMedium", {}, "Medium") },
                        { id: "bold", label: t("studio.silhouettes.weightBold", {}, "Bold") },
                      ]}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <div className="text-xs font-semibold text-on-surface">
                  {t("studio.silhouettes.density", {}, "Camouflage Dot Density")}
                </div>
                <span className="text-xs font-mono text-on-surface-variant">{silDensityPct}%</span>
              </div>
              <Slider
                min="25"
                max="70"
                step="1"
                name="silhouette_density_slider"
                aria-label={t("studio.a11y.silhouetteDensitySlider")}
                value={silDensityPct}
                onChange={(val) => updateSettings({ silhouette_density: Number(val) / 100 })}
              />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 pt-4 border-t border-outline-variant/30">
        <div className="section-label block mb-1">{t("studio.frames.frameStyle") || "Layout Frame Style"}</div>
        <div className="flex overflow-x-auto gap-3.5 px-3.5 pt-3.5 pb-3 custom-scrollbar snap-x scroll-smooth scroll-pl-3.5">
          {FRAME_STYLES.map((style) => (
            <div key={style} className="w-[88px] sm:w-[98px] shrink-0 snap-start p-0.5">
              <StylePreviewCard
                title={style}
                isSelected={!hasSilhouette && settings.frame_style === style}
                onClick={() =>
                  updateSettings({
                    frame_style: style as any,
                    ...(style !== "none" ? { silhouette_style: "none" } : {}),
                  })
                }
              >
                <img src={`/previews/frames/${style}.png?v=5`} alt={`${style.replace(/_/g, ' ')} layout frame`} loading="lazy" width={64} height={64} className="w-[70%] h-[70%] object-contain" />
              </StylePreviewCard>
            </div>
          ))}
        </div>
      </div>

      {settings.frame_style !== "none" && (
        <div className="space-y-4 pt-4 border-t border-outline-variant/30">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="block text-xs font-semibold">{t("studio.frames.frameColor") || "Frame Color"}</div>
              <div className="flex items-center gap-3">
                <input name="layout_frame_color_picker" aria-label={t("studio.a11y.frameColorPicker")}
                  type="color"
                  value={settings.frame_color}
                  onChange={(e) => updateSettings({ frame_color: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer border border-outline-variant"
                />
                <span className="text-sm font-mono text-on-surface-variant uppercase">{settings.frame_color}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="text-xs font-semibold">{t("studio.frames.framePadding") || "Frame Padding"}</div>
              <span className="text-xs text-on-surface-variant">{settings.frame_padding}px</span>
            </div>
            <Slider min="0"
              max="100"
              step="1"
              name="frame_padding_slider"
              aria-label={t("studio.a11y.framePaddingSlider")}
              value={settings.frame_padding}
              onChange={(val) => updateSettings({ frame_padding: val })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="text-xs font-semibold">{t("studio.frames.cornerRadius") || "Corner Roundness"}</div>
              <span className="text-xs text-on-surface-variant">{settings.frame_radius}px</span>
            </div>
            <Slider min="0"
              max="50"
              step="1"
              name="frame_radius_slider"
              aria-label={t("studio.a11y.frameRadiusSlider")}
              value={settings.frame_radius}
              onChange={(val) => updateSettings({ frame_radius: val })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="text-xs font-semibold">{t("studio.frames.borderThickness") || "Border Thickness"}</div>
              <span className="text-xs text-on-surface-variant">{settings.frame_border}px</span>
            </div>
            <Slider min="0"
              max="50"
              step="1"
              name="frame_border_slider"
              aria-label={t("studio.a11y.frameBorderSlider")}
              value={settings.frame_border}
              onChange={(val) => updateSettings({ frame_border: val })}
            />
          </div>
        </div>
      )}

      <div className="space-y-3 pt-4 border-t border-outline-variant/30">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <div className="section-label block">{t("studio.frames.textStyleTitle", {}, "Text Style")}</div>
            {hasSilhouette && (
              <span className="text-[11px] text-on-surface-variant">
                {t("studio.silhouettes.ctaCompatibleHint", {}, "Container frames replace silhouettes; pill & ribbon CTAs work cleanly with shapes.")}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowAllTextFrames((prev) => !prev)}
            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            {showAllTextFrames
              ? t("studio.frames.collapseStrip", {}, "Compact strip")
              : t("studio.frames.expandAll", { count: textStyleCount }, `Show all (${textStyleCount})`)}
          </button>
        </div>

        <UnderlineTabs
          scrollable
          activeId={textCategory}
          onChange={(catId) => setTextCategory(catId)}
          tabs={TEXT_FRAME_CATEGORIES.map((cat) => ({
            id: cat.id,
            label: t(cat.key, {}, cat.fallback),
          }))}
        />

        <div
          className={
            showAllTextFrames
              ? "grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 px-1 pt-2 pb-2"
              : "flex overflow-x-auto gap-3.5 px-3.5 pt-3.5 pb-3 custom-scrollbar snap-x scroll-smooth scroll-pl-3.5"
          }
        >
          {visibleTextStyles.map((style) => {
            const isSilCompat = SILHOUETTE_COMPATIBLE_TEXT_STYLES.has(style);
            return (
              <div
                key={style}
                className={`${
                  showAllTextFrames ? "p-0.5" : "w-[88px] sm:w-[98px] shrink-0 snap-start p-0.5"
                } ${
                  hasSilhouette && !isSilCompat ? "opacity-65 hover:opacity-100 transition-opacity" : ""
                }`}
              >
                <StylePreviewCard
                  title={style}
                  isSelected={settings.text_style === style}
                  onClick={() => {
                    const nextDefaultCta = ALL_DEFAULT_CTAS[style];
                    const nextSublabel = ((dict as any)?.studio?.frames?.sublabels?.[style]) || "";
                    const curText = (settings.frame_text || "").trim().toUpperCase();
                    const isUntouchedDefault =
                      !curText ||
                      curText === "SCAN ME" ||
                      Object.values(ALL_DEFAULT_CTAS).includes(curText);
                    updateSettings({
                      text_style: style as any,
                      frame_sublabel: nextSublabel,
                      ...(nextDefaultCta && isUntouchedDefault ? { frame_text: nextDefaultCta } : {}),
                      ...(hasSilhouette && !isSilCompat ? { silhouette_style: "none" } : {}),
                    });
                  }}
                >
                  <img src={`/previews/text_styles/${style}.png?v=6`} alt={`${style.replace(/_/g, ' ')} text frame`} loading="lazy" width={64} height={64} className="w-[70%] h-[70%] object-contain" />
                </StylePreviewCard>
              </div>
            );
          })}
        </div>
      </div>

      {settings.text_style !== "none" && (
        <div className="space-y-6 pt-4 border-t border-outline-variant/60">
          <div className="space-y-2.5">
            <div className="section-label flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {t("studio.frames.frameText") || "Customize Frame Text"}
            </div>
            <input name="frame_text_input" aria-label={t("studio.a11y.frameTextInput")}
              type="text"
              value={settings.frame_text}
              onChange={(e) => updateSettings({ frame_text: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-outline-variant rounded-md bg-surface-container-lowest focus:border-accent transition-colors outline-none font-semibold text-base text-center"
              placeholder={ctaSuggestions[0] || "SCAN ME"}
            />
            {/* Quick CTA Suggestion Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {ctaSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => updateSettings({ frame_text: suggestion })}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                    settings.frame_text === suggestion
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-surface-container-lowest hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface border-outline-variant"
                  }`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const defaultSublabel: string = ((dict as any)?.studio?.frames?.sublabels?.[settings.text_style]) || "";
            if (!defaultSublabel && !settings.frame_sublabel) return null;
            const supportsSplit = defaultSublabel.includes("|");
            return (
              <div className="space-y-2">
                <div className="section-label flex items-center justify-between gap-2">
                  <span>{t("studio.frames.sublabelTitle", {}, "Secondary Badge Text")}</span>
                  {supportsSplit && (
                    <span className="text-[11px] font-normal text-on-surface-variant">
                      {t("studio.frames.sublabelSplitHint", {}, "Use | to split lines")}
                    </span>
                  )}
                </div>
                <input
                  name="frame_sublabel_input"
                  aria-label={t("studio.a11y.frameSublabelInput", {}, "Secondary frame badge label")}
                  type="text"
                  value={settings.frame_sublabel || ""}
                  onChange={(e) => updateSettings({ frame_sublabel: e.target.value })}
                  placeholder={defaultSublabel || t("studio.frames.sublabelPlaceholder", {}, "e.g. STORE HOURS")}
                  className="w-full px-3.5 py-2 border border-outline-variant rounded-md bg-surface-container-lowest focus:border-accent transition-colors outline-none font-medium text-sm text-center"
                />
              </div>
            );
          })()}

          <div className="space-y-3">
            <div className="section-label block mb-1">{t("studio.frames.fontFamily") || "Font Style"}</div>
            <PremiumFontSelect
              value={settings.font_name}
              onChange={(font) => updateSettings({ font_name: font as any })}
              fonts={fontStyles}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="block text-xs font-semibold">{t("studio.frames.frameColor") || "Frame Color"}</div>
              <div className="flex items-center gap-3">
                <input name="text_frame_color_picker" aria-label={t("studio.a11y.textFrameColorPicker")}
                  type="color"
                  value={settings.frame_color}
                  onChange={(e) => updateSettings({ frame_color: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer border border-outline-variant"
                />
                <span className="text-sm font-mono text-on-surface-variant uppercase">{settings.frame_color}</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="block text-xs font-semibold">{t("studio.frames.textColor") || "Text Color"}</div>
              <div className="flex items-center gap-3">
                <input name="frame_text_color_picker" aria-label={t("studio.a11y.frameTextColorPicker")}
                  type="color"
                  value={settings.frame_text_color}
                  onChange={(e) => updateSettings({ frame_text_color: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer border border-outline-variant"
                />
                <span className="text-sm font-mono text-on-surface-variant uppercase">{settings.frame_text_color}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-outline-variant/30">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <div className="text-xs font-semibold">{t("studio.frames.textSize") || "Label Text Size"}</div>
                <span className="text-xs text-on-surface-variant">{settings.frame_text_size}px</span>
              </div>
              <Slider min="20"
                max="120"
                step="1"
                name="frame_text_size_slider"
                aria-label={t("studio.a11y.frameTextSizeSlider")}
                value={settings.frame_text_size}
                onChange={(val) => updateSettings({ frame_text_size: val })}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
