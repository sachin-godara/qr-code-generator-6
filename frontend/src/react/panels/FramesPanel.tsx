import { useEffect, useState } from "react";
import { Type } from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { Slider } from "@/components/ui/Slider";
import { StylePreviewCard } from "@/components/previews/StylePreviewCard";
import { FRAME_STYLES, TEXT_STYLES, SILHOUETTE_STYLES } from "@/data/options";
import { SILHOUETTE_SPECS, type SilhouetteCategory } from "@/engines/clientQR/silhouetteData";
import { PremiumFontSelect } from "@/components/ui/PremiumFontSelect";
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
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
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

        {/* Category filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {SILHOUETTE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSilCategory(cat.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                silCategory === cat.id
                  ? "bg-primary text-white border-primary shadow-sm"
                  : "bg-surface-container-low text-on-surface-variant border-outline-variant/50 hover:text-on-surface hover:border-outline-variant"
              }`}
            >
              {t(cat.key, {}, cat.fallback)}
            </button>
          ))}
        </div>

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
                  style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.12))" }}
                />
              </StylePreviewCard>
            </div>
          ))}
        </div>

        {hasSilhouette && (
          <div className="space-y-4 p-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/60">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-on-surface">
                {t("studio.silhouettes.colorMode", {}, "Outer Dot Palette")}
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-surface-container p-1 rounded-xl border border-outline-variant/40">
                {(
                  [
                    ["match_dots", t("studio.silhouettes.paletteMatchDots", {}, "Match Dots")],
                    ["custom", t("studio.silhouettes.paletteCustom", {}, "Custom Color")],
                    ["match_frame", t("studio.silhouettes.paletteMatchFrame", {}, "Frame Color")],
                  ] as const
                ).map(([modeId, modeLabel]) => (
                  <button
                    key={modeId}
                    type="button"
                    onClick={() => updateSettings({ silhouette_color_mode: modeId })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                      silColorMode === modeId
                        ? "bg-white text-primary shadow-sm ring-1 ring-black/5"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {modeLabel}
                  </button>
                ))}
              </div>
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
                    value={settings.silhouette_color || "#2563eb"}
                    onChange={(e) => updateSettings({ silhouette_color: e.target.value })}
                    className="w-9 h-9 rounded-lg cursor-pointer border border-outline-variant"
                  />
                  <span className="text-xs font-mono text-on-surface-variant uppercase">
                    {settings.silhouette_color || "#2563eb"}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-on-surface">
                  {t("studio.silhouettes.surfaceMode", {}, "Card Surface")}
                </div>
                <div className="grid grid-cols-3 gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/40">
                  {(
                    [
                      ["clean", t("studio.silhouettes.surfaceClean", {}, "Clean")],
                      ["tinted", t("studio.silhouettes.surfaceTinted", {}, "Tinted")],
                      ["sticker", t("studio.silhouettes.surfaceSticker", {}, "Sticker")],
                    ] as const
                  ).map(([surfId, surfLabel]) => (
                    <button
                      key={surfId}
                      type="button"
                      onClick={() => updateSettings({ silhouette_surface: surfId })}
                      className={`py-1 px-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                        silSurface === surfId
                          ? "bg-white text-primary shadow-sm ring-1 ring-black/5"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {surfLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-on-surface">
                  {t("studio.silhouettes.fauxScale", {}, "Faux Dot Scale")}
                </div>
                <div className="grid grid-cols-3 gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/40">
                  {(
                    [
                      ["auto", t("studio.silhouettes.scaleAuto", {}, "Auto")],
                      ["fine", t("studio.silhouettes.scaleFine", {}, "Fine")],
                      ["bold", t("studio.silhouettes.scaleBold", {}, "Bold")],
                    ] as const
                  ).map(([scaleId, scaleLabel]) => (
                    <button
                      key={scaleId}
                      type="button"
                      onClick={() => updateSettings({ silhouette_faux_scale: scaleId })}
                      className={`py-1 px-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                        silFauxScale === scaleId
                          ? "bg-white text-primary shadow-sm ring-1 ring-black/5"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {scaleLabel}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {activeSilSpec?.outlineByDefault === false ? (
              <div className="text-[11px] text-on-surface-variant italic">
                {t("studio.silhouettes.outlineNotAvailable", {}, "Soft feathered silhouette (no border)")}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-on-surface">
                      {t("studio.silhouettes.outlineToggle", {}, "Outer Contour Outline")}
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      {t("studio.silhouettes.outlineHint", {}, "Crisp vector stroke defining the outer silhouette boundary")}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={outlineEnabled}
                    onClick={() => updateSettings({ silhouette_outline: !(settings.silhouette_outline ?? true) })}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      outlineEnabled ? "bg-primary" : "bg-outline-variant"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                        outlineEnabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {outlineEnabled && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="text-xs font-semibold text-on-surface">
                      {t("studio.silhouettes.outlineWeight", {}, "Outline Weight")}
                    </div>
                    <div className="grid grid-cols-3 gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/40 w-44">
                      {(
                        [
                          ["thin", t("studio.silhouettes.weightThin", {}, "Thin")],
                          ["medium", t("studio.silhouettes.weightMedium", {}, "Medium")],
                          ["bold", t("studio.silhouettes.weightBold", {}, "Bold")],
                        ] as const
                      ).map(([wId, wLabel]) => (
                        <button
                          key={wId}
                          type="button"
                          onClick={() => updateSettings({ silhouette_outline_weight: wId })}
                          className={`py-1 px-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                            silOutlineWeight === wId
                              ? "bg-white text-primary shadow-sm ring-1 ring-black/5"
                              : "text-on-surface-variant hover:text-on-surface"
                          }`}
                        >
                          {wLabel}
                        </button>
                      ))}
                    </div>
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
                <img src={`/previews/frames/${style}.png?v=5`} alt={`${style.replace(/_/g, ' ')} layout frame`} loading="lazy" width={64} height={64} className="w-[70%] h-[70%] object-contain" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.15))" }} />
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
              <div className="text-xs font-semibold">{t("studio.logo.padding") || "Frame Padding"}</div>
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
              <div className="text-xs font-semibold">{t("studio.logo.cardShape") || "Corner Radius"}</div>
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
          <div className="section-label block">{t("studio.frames.textStyleTitle", {}, "Text Style")}</div>
          {hasSilhouette && (
            <span className="text-[11px] text-on-surface-variant">
              {t("studio.silhouettes.ctaCompatibleHint", {}, "Container frames replace silhouettes; pill & ribbon CTAs work cleanly with shapes.")}
            </span>
          )}
        </div>
        <div className="flex overflow-x-auto gap-3.5 px-3.5 pt-3.5 pb-3 custom-scrollbar snap-x scroll-smooth scroll-pl-3.5">
          {TEXT_STYLES.map((style) => {
            const isSilCompat = SILHOUETTE_COMPATIBLE_TEXT_STYLES.has(style);
            return (
              <div
                key={style}
                className={`w-[88px] sm:w-[98px] shrink-0 snap-start p-0.5 ${
                  hasSilhouette && !isSilCompat ? "opacity-65 hover:opacity-100 transition-opacity" : ""
                }`}
              >
                <StylePreviewCard
                  title={style}
                  isSelected={settings.text_style === style}
                  onClick={() =>
                    updateSettings({
                      text_style: style as any,
                      ...(hasSilhouette && !isSilCompat ? { silhouette_style: "none" } : {}),
                    })
                  }
                >
                  <img src={`/previews/text_styles/${style}.png?v=5`} alt={`${style.replace(/_/g, ' ')} text frame`} loading="lazy" width={64} height={64} className="w-[70%] h-[70%] object-contain" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.15))" }} />
                </StylePreviewCard>
              </div>
            );
          })}
        </div>
      </div>

      {settings.text_style !== "none" && (
        <div className="space-y-6">
          <div className="space-y-3 bg-primary/5 p-4 rounded-xl border border-primary/20 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
            <div className="block text-sm font-bold text-primary flex items-center gap-2">
              <Type className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {t("studio.frames.frameText") || "Customize Frame Text"}
            </div>
            <input name="frame_text_input" aria-label={t("studio.a11y.frameTextInput")}
              type="text"
              value={settings.frame_text}
              onChange={(e) => updateSettings({ frame_text: e.target.value })}
              className="w-full p-4 border-2 border-primary/30 rounded-xl bg-white focus:ring-2 focus:ring-primary focus:border-primary transition-all outline-none font-bold text-lg text-center shadow-inner"
              placeholder={ctaSuggestions[0] || "SCAN ME"}
            />
            {/* Quick CTA Suggestion Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1 justify-center">
              {ctaSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => updateSettings({ frame_text: suggestion })}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all ${
                    settings.frame_text === suggestion
                      ? "bg-primary text-white border-primary shadow-xs"
                      : "bg-white/80 hover:bg-white text-on-surface-variant hover:text-on-surface border-outline-variant/60 hover:border-primary/40"
                  }`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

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
                <div className="text-xs font-semibold">{t("studio.download.resolution") || "Text Size"}</div>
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
