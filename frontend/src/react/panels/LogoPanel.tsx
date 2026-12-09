import { useState, useMemo, useRef } from "react";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Circle,
  Contact,
  CreditCard,
  LayoutGrid,
  Palette,
  Pipette,
  PlayCircle,
  RotateCcw,
  Search,
  SearchX,
  Share2,
  Square,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { Slider } from "@/components/ui/Slider";
import { ScannabilityAlert } from "@/components/ui/ScannabilityAlert";
import { PresetLogoPreview, LOGO_ITEMS, LOGO_CATEGORIES } from "@/components/previews/SvgIcons";
import { useTranslation } from "@/i18n/useTranslation";

const logoCardShapes = ["None", "Circle", "Rounded Square"];

export function LogoPanel() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const [logoSearchQuery, setLogoSearchQuery] = useState("");
  const [activeLogoCategory, setActiveLogoCategory] = useState("All");
  const styleScrollRef = useRef<HTMLDivElement>(null);
  const previewSampleName =
    settings.preset_logo && settings.preset_logo !== "None" ? settings.preset_logo : "Store";

  const filteredLogos = useMemo(() => {
    let result = LOGO_ITEMS.filter(l => l.id !== "None"); // Exclude "None" from grid
    
    if (activeLogoCategory !== "All") {
      result = result.filter(l => l.category === activeLogoCategory);
    }
    
    if (logoSearchQuery) {
      const q = logoSearchQuery.toLowerCase();
      result = result.filter(l => 
        l.label.toLowerCase().includes(q) || 
        l.keywords?.some((k: string) => k.toLowerCase().includes(q))
      );
    }
    return result;
  }, [activeLogoCategory, logoSearchQuery]);

  const hasLogo = settings.preset_logo !== "None" || !!settings.logo_image;

  return (
    <div className="space-y-6">
      {/* Custom Premium Drag-and-Drop Zone */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-center border-2 border-dashed border-outline-variant hover:border-primary/40 rounded-2xl p-4 sm:p-5 bg-surface/40 hover:bg-primary/5 transition-all duration-300 cursor-pointer relative group overflow-hidden gap-3">
          <input name="custom_logo_upload" aria-label={t("studio.a11y.logoUpload")}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onloadend = () => {
                  updateSettings({
                    logo_image: reader.result as string,
                    preset_logo: "None"
                  });
                };
                reader.readAsDataURL(file);
              }
            }}
            className="absolute inset-0 opacity-0 cursor-pointer z-10"
          />

          {settings.logo_image ? (
            <div className="flex flex-row items-center gap-3 text-left">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-outline-variant/60 shadow-sm bg-white p-1 relative group/thumb transition-transform group-hover:scale-105 shrink-0">
                <img src={settings.logo_image} alt={t("studio.logo.uploadedPreviewAlt")} width={48} height={48} className="w-full h-full object-contain rounded-lg" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity duration-200 flex items-center justify-center rounded-lg z-20 backdrop-blur-[1px]">
                  <button
                    type="button"
                    aria-label={t("studio.logo.removeUploaded")}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      updateSettings({ logo_image: null });
                    }}
                    className="p-1.5 bg-error text-white rounded-full hover:bg-error/90 transition-transform hover:scale-110 shadow-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div>
                <p className="text-[13px] font-bold text-on-surface">{t("studio.logo.customLoaded")}</p>
                <p className="text-[10px] text-on-surface-variant/80 font-medium">{t("studio.logo.clickReplace")}</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-row items-center gap-3 text-left z-0">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-all duration-300 shadow-sm border border-primary/10 shrink-0">
                <Upload className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-on-surface">{t("studio.logo.uploadCustom")}</p>
                <p className="text-[10px] text-on-surface-variant font-medium">PNG, JPG, WEBP</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-outline-variant/60" />

      {/* Visual Theme Style Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="section-label">
            {t("studio.logo.iconVisualStyle") || t("studio.logo.iconStyle")}
          </span>
          <div className="flex items-center gap-1 md:hidden">
            <button
              type="button"
              onClick={() => styleScrollRef.current?.scrollBy({ left: -160, behavior: "smooth" })}
              className="p-1 rounded-md border border-outline-variant/60 bg-surface text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              aria-label={t("studio.design.scrollLeft") || "Scroll left"}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => styleScrollRef.current?.scrollBy({ left: 160, behavior: "smooth" })}
              className="p-1 rounded-md border border-outline-variant/60 bg-surface text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              aria-label={t("studio.design.scrollRight") || "Scroll right"}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div
          ref={styleScrollRef}
          className="flex gap-2 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-7 md:overflow-visible md:pb-0"
        >
          {[
            { id: "badge" as const, label: t("studio.logoStyles.badge") },
            { id: "duotone" as const, label: t("studio.logoStyles.duotone") },
            { id: "glyph" as const, label: t("studio.logoStyles.glyph") },
            { id: "sculpted" as const, label: t("studio.logoStyles.sculpted") },
            { id: "editorial" as const, label: t("studio.logoStyles.editorial") },
            { id: "diecut" as const, label: t("studio.logoStyles.diecut") },
            { id: "swiss" as const, label: t("studio.logoStyles.swiss") },
          ].map((style) => {
            const isSelected = (settings.logo_icon_style || "badge") === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => {
                  const updates: Record<string, unknown> = { logo_icon_style: style.id };
                  if (style.id === "glyph") {
                    updates.logo_clear_size = 0;
                  } else if (settings.logo_clear_size === 0) {
                    updates.logo_clear_size = 0.5;
                  }
                  updateSettings(updates as Partial<typeof settings>);
                }}
                className={`group shrink-0 w-[76px] md:w-auto flex flex-col items-center justify-between gap-1.5 py-2 px-1.5 rounded-xl border transition-all outline-none cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20 text-primary shadow-xs"
                    : "border-outline-variant/70 bg-surface hover:border-outline-variant hover:bg-surface-container-low text-on-surface-variant"
                }`}
              >
                <PresetLogoPreview
                  name={previewSampleName}
                  colorMode={settings.logo_color_mode || "default"}
                  customColor={settings.logo_custom_color || "#000000"}
                  cardShape={settings.logo_card_shape || "Rounded Square"}
                  iconStyle={style.id}
                  size="w-7 h-7"
                />
                <span className="text-[10px] font-semibold leading-tight text-center line-clamp-2">
                  {style.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Icon Studio: Search & Category Filter Pills */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
            <span className="section-label font-bold text-on-surface">
              {t("studio.logo.choosePreset") || "Preset Icon Gallery"} ({filteredLogos.length})
            </span>
            {settings.preset_logo !== "None" && !settings.logo_image && (
              <button
                type="button"
                onClick={() => updateSettings({ preset_logo: "None" })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-600 text-white hover:bg-red-700 shadow-xs transition-all cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" strokeWidth={2.25} aria-hidden="true" />
                {t("studio.buttons.reset") || "Reset"}
              </button>
            )}
          </div>
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/70 pointer-events-none" strokeWidth={1.75} aria-hidden="true" />
            <input name="logo_icon_search" aria-label={t("studio.logo.searchIcons")}
              type="text"
              placeholder={t("studio.logo.searchIcons") || "Search icons..."}
              value={logoSearchQuery}
              onChange={(e) => setLogoSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 bg-surface/50 border border-outline-variant rounded-xl text-xs placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
            />
            {logoSearchQuery && (
              <button
                type="button"
                onClick={() => setLogoSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-0.5 rounded-full"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills (single clean scrollable row) */}
        <div className="flex gap-1 overflow-x-auto no-scrollbar p-1 bg-surface-container-low rounded-xl mb-2 border border-outline-variant/40">
          {LOGO_CATEGORIES.map((category) => {
            const catKeyMap: Record<string, string> = {
              "All": "all",
              "Social & Apps": "social",
              "Tech & Contact": "tech",
              "Business & Pay": "business",
              "Media & More": "media"
            };
            const categoryLabel = t(`studio.logoCategories.${catKeyMap[category] || category}`) || category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveLogoCategory(category)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-200 flex items-center justify-center outline-none cursor-pointer ${activeLogoCategory === category
                    ? "text-primary"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-black/5"
                  }`}
              >
                {activeLogoCategory === category && (
                  <div className="absolute inset-0 bg-white shadow-sm ring-1 ring-black/5 rounded-lg transition-all duration-200" />
                )}
                <div className="relative z-10 flex items-center gap-1.5">
                  {category === "All" && <LayoutGrid className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                  {category === "Social & Apps" && <Share2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                  {category === "Tech & Contact" && <Contact className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                  {category === "Business & Pay" && <CreditCard className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                  {category === "Media & More" && <PlayCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                  {categoryLabel}
                </div>
              </button>
            );
          })}
        </div>

        {/* Reactive Icon Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-2.5 max-h-[340px] overflow-y-auto p-2 sm:p-3.5 border border-outline-variant/40 rounded-2xl bg-surface/20">
          {filteredLogos.length > 0 ? (
            filteredLogos.map((item) => {
              const isSelected = settings.preset_logo === item.id && !settings.logo_image;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateSettings({ preset_logo: item.id as any, logo_image: null })}
                  className={`p-2 sm:p-2.5 rounded-xl flex flex-col items-center justify-center gap-1.5 sm:gap-2 border transition-all duration-200 group relative ${isSelected
                      ? "bg-primary/10 text-primary border-primary border-2 ring-2 ring-primary/15 shadow-sm font-semibold"
                      : "bg-white hover:bg-surface-container-lowest border-outline-variant hover:border-primary/40 text-on-surface shadow-2xs hover:shadow-md hover:-translate-y-0.5"
                    }`}
                >
                  <PresetLogoPreview
                    name={item.id}
                    colorMode={settings.logo_color_mode || "default"}
                    customColor={settings.logo_custom_color || "#000000"}
                    cardShape={settings.logo_card_shape || "Rounded Square"}
                    iconStyle={settings.logo_icon_style || "badge"}
                  />
                  <span className="text-[10px] sm:text-[11px] line-clamp-2 sm:truncate max-w-full font-medium tracking-tight text-center leading-tight">{item.label}</span>
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-white"></div>
                  )}
                </button>
              );
            })
          ) : (
            <div className="col-span-full py-8 text-center text-on-surface-variant">
              <SearchX className="w-7 h-7 opacity-40 mx-auto mb-1.5" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-xs font-semibold">{t("studio.logo.noIconsMatch", { query: logoSearchQuery })}</p>
              <button
                type="button"
                onClick={() => { setLogoSearchQuery(""); setActiveLogoCategory("All"); }}
                className="mt-2 text-[11px] text-primary hover:underline font-bold"
              >
                {t("studio.logo.clearFilters")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Preset Logo Color Mode & Color Picker */}
      {settings.preset_logo !== "None" && !settings.logo_image && (
        <div className="space-y-3 p-3.5 bg-surface-container-low rounded-xl border border-outline-variant">
          <div className="block text-xs font-bold text-on-surface flex items-center justify-between">
            <span>
              {t("studio.logo.presetColor")}
            </span>
            <span className="text-[10px] text-on-surface-variant font-mono uppercase">
              {settings.logo_color_mode === "default" ? t("studio.logo.defaultBrand") : settings.logo_custom_color}
            </span>
          </div>
          <div className="flex p-1 bg-surface-container-low rounded-xl border border-outline-variant/30 mb-2">
            <button
              type="button"
              onClick={() => updateSettings({ logo_color_mode: "default" })}
              className={`relative flex-1 py-2 px-3 rounded-lg text-[13px] font-semibold flex items-center justify-center transition-colors outline-none ${settings.logo_color_mode === "default"
                ? "text-primary"
                : "text-on-surface-variant hover:text-on-surface hover:bg-black/5"
                }`}
            >
              {settings.logo_color_mode === "default" && (
                <div className="absolute inset-0 bg-white shadow-sm ring-1 ring-black/5 rounded-lg transition-all duration-200" />
              )}
              <div className="relative z-10 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {t("studio.logo.defaultBrand")}
              </div>
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ logo_color_mode: "custom" })}
              className={`relative flex-1 py-2 px-3 rounded-lg text-[13px] font-semibold flex items-center justify-center transition-colors outline-none ${settings.logo_color_mode === "custom"
                ? "text-primary"
                : "text-on-surface-variant hover:text-on-surface hover:bg-black/5"
                }`}
            >
              {settings.logo_color_mode === "custom" && (
                <div className="absolute inset-0 bg-white shadow-sm ring-1 ring-black/5 rounded-lg transition-all duration-200" />
              )}
              <div className="relative z-10 flex items-center gap-1.5">
                <Pipette className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {t("studio.logo.customColor")}
              </div>
            </button>
          </div>

          {settings.logo_color_mode === "custom" && (
            <div className="space-y-2 pt-2 border-t border-outline-variant/40">
              <div className="text-[11px] font-semibold text-on-surface-variant block">{t("studio.logo.pickCustomColor")}:</div>
              <div className="flex items-center gap-3">
                <input name="logo_custom_color_picker" aria-label={t("studio.a11y.logoColorPicker")}
                  type="color"
                  value={settings.logo_custom_color || "#000000"}
                  onChange={(e) => updateSettings({ logo_custom_color: e.target.value })}
                  className="w-9 h-9 rounded-lg cursor-pointer border border-outline-variant p-0.5 bg-white"
                />
                <input name="logo_custom_color_hex" aria-label={t("studio.a11y.logoColorHex")}
                  type="text"
                  value={settings.logo_custom_color || "#000000"}
                  onChange={(e) => updateSettings({ logo_custom_color: e.target.value })}
                  className="flex-1 p-2 text-xs font-mono border border-outline-variant rounded-lg bg-white uppercase"
                />
              </div>
              {/* Preset Color Swatches */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["#000000", "#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => updateSettings({ logo_custom_color: c })}
                    className={`w-6 h-6 rounded-full border border-outline-variant/60 shadow-xs transition-transform hover:scale-110 ${(settings.logo_custom_color || "#000000").toLowerCase() === c ? "ring-2 ring-primary ring-offset-1" : ""
                      }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {hasLogo && (
        <div className="space-y-6 pt-4 border-t border-outline-variant/30">
          {/* Logo Size */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="text-xs font-semibold">
                {t("studio.logo.logoSize")}
              </div>
              <span className="text-xs text-on-surface-variant font-medium">{Math.round(settings.logo_size_ratio * 100)}%</span>
            </div>
            <Slider min="0.10"
              max="0.30"
              step="0.01"
              name="logo_size_slider"
              aria-label={t("studio.a11y.logoSizeSlider")}
              value={settings.logo_size_ratio}
              onChange={(val) => updateSettings({ logo_size_ratio: val })}
            />
            <ScannabilityAlert
              show={settings.logo_size_ratio > 0.18}
              message={t("studio.advanced.testScanRecommended")}
              compact={true}
            />
          </div>

          {/* Dot Clearance */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="text-xs font-semibold">
                {t("studio.logo.clearance")}
              </div>
              <span className="text-xs text-on-surface-variant font-medium">
                {settings.logo_clear_size === -1
                  ? t("studio.logo.overlapNone")
                  : settings.logo_clear_size === 0
                    ? t("studio.logo.tightZero")
                    : t("studio.logo.dotsUnit", { val: settings.logo_clear_size.toFixed(1) })}
              </span>
            </div>
            <Slider min="-1"
              max="2"
              step="0.1"
              name="logo_clearance_slider"
              aria-label={t("studio.a11y.logoClearanceSlider")}
              value={settings.logo_clear_size}
              onChange={(val) => updateSettings({ logo_clear_size: val })}
            />
            <ScannabilityAlert
              show={settings.logo_clear_size > 0.5}
              message={t("studio.advanced.testScanRecommended")}
              compact={true}
            />
            <p className="text-[10px] text-on-surface-variant/80">
              {t("studio.logo.clearanceHint")}
            </p>
          </div>

          {/* Logo Card Shape */}
          <div className="space-y-3">
            <div className="block text-xs font-semibold">
              {t("studio.logo.cardShape")}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {logoCardShapes.map((shape) => {
                const isSelected = settings.logo_card_shape === shape;
                return (
                  <button
                    key={shape}
                    onClick={() => updateSettings({ logo_card_shape: shape as any })}
                    className={`py-2.5 px-1 sm:p-3 border rounded-xl text-xs flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all duration-200 overflow-hidden text-center touch-press ${isSelected
                      ? "bg-primary/10 text-primary border-primary font-bold shadow-sm ring-2 ring-primary/15"
                      : "bg-white hover:bg-surface-container border-outline-variant text-on-surface"
                      }`}
                  >
                    {shape === "None" && <Ban className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                    {shape === "Circle" && <Circle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                    {shape === "Rounded Square" && <Square className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                    <span className="truncate max-w-full text-[11px] sm:text-xs leading-tight">
                      {shape === "Rounded Square" ? (
                        <>
                          <span className="sm:hidden">{t("studio.logo.squareShort")}</span>
                          <span className="hidden sm:inline">{t("studio.logo.shapeSquare")}</span>
                        </>
                      ) : shape === "Circle" ? t("studio.logo.shapeCircle") : t("studio.logo.shapeNone")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Padding (only if Card Shape !== "None") */}
          {settings.logo_card_shape !== "None" && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <div className="text-xs font-semibold">
                  {t("studio.logo.padding")}
                </div>
                <span className="text-xs text-on-surface-variant">{settings.logo_card_padding}px</span>
              </div>
              <Slider min="0"
                max="30"
                step="1"
                name="logo_card_padding_slider"
                aria-label={t("studio.a11y.logoCardPaddingSlider")}
                value={settings.logo_card_padding}
                onChange={(val) => updateSettings({ logo_card_padding: val })}
              />
            </div>
          )}

          {/* Remove Logo Background Color (only for custom uploaded logo) */}
          {!!settings.logo_image && (
            <div className="space-y-4 pt-4 border-t border-outline-variant/30">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="remove_logo_bg"
                  checked={settings.remove_logo_bg}
                  onChange={(e) => updateSettings({ remove_logo_bg: e.target.checked })}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-outline-variant cursor-pointer"
                />
                <label htmlFor="remove_logo_bg" className="text-sm font-semibold cursor-pointer">
                  {t("studio.logo.removeBg")}
                </label>
              </div>

              {settings.remove_logo_bg && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="block text-xs font-semibold">
                      {t("studio.logo.colorToRemove")}
                    </div>
                    <div className="flex items-center gap-3">
                      <input name="logo_bg_color_picker" aria-label={t("studio.a11y.logoBgRemovePicker")}
                        type="color"
                        value={settings.logo_bg_color}
                        onChange={(e) => updateSettings({ logo_bg_color: e.target.value })}
                        className="w-10 h-10 rounded-lg cursor-pointer border border-outline-variant"
                      />
                      <span className="text-sm font-mono text-on-surface-variant uppercase">{settings.logo_bg_color}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="text-xs font-semibold">
                        {t("studio.logo.colorTolerance")}
                      </div>
                      <span className="text-xs text-on-surface-variant">{settings.logo_bg_tolerance}</span>
                    </div>
                    <Slider min="0"
                      max="150"
                      step="1"
                      name="logo_bg_tolerance_slider"
                      aria-label={t("studio.a11y.logoBgToleranceSlider")}
                      value={settings.logo_bg_tolerance}
                      onChange={(val) => updateSettings({ logo_bg_tolerance: val })}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
