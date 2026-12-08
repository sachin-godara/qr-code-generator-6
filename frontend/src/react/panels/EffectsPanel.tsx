import { useState } from "react";
import {
  Activity,
  AudioLines,
  Ban,
  Blend,
  Droplets,
  Film,
  HeartPulse,
  Info,
  Layers,
  Orbit,
  Square,
  SquareRoundCorner,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { Slider } from "@/components/ui/Slider";
import { ANIMATION_STYLES } from "@/data/options";
import { type QRSettings } from "@/types/qr";
import { useTranslation } from "@/i18n/useTranslation";

const GRADIENT_PRESETS = [
  { name: "Sunset", start: "#ff7e5f", end: "#feb47b" },
  { name: "Ocean", start: "#2b5876", end: "#4e4376" },
  { name: "Cyberpunk", start: "#ff0844", end: "#ffb199" },
  { name: "Forest", start: "#11998e", end: "#38ef7d" },
  { name: "Amethyst", start: "#9D50BB", end: "#6E48AA" },
  { name: "Monochrome", start: "#000000", end: "#71717a" },
];

export function EffectsPanel() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const { downloadFormat, downloadSize, setDownloadFormat, setDownloadSize } = useDownloadStore();
  const [showCustomGradient, setShowCustomGradient] = useState(false);
  const [showCustomShadow, setShowCustomShadow] = useState(false);

  const activeAnimation = settings.animation_style || "none";
  const animSpeed = settings.animation_speed || "normal";

  const animationMeta: Record<string, { Icon: LucideIcon; name: string }> = {
    none: { Icon: Ban, name: t("studio.animation.none", {}, "Static") },
    equalizer_pulse: { Icon: AudioLines, name: t("studio.animation.equalizerPulse", {}, "Equalizer Pulse") },
    orbiting_seal: { Icon: Orbit, name: t("studio.animation.orbitingSeal", {}, "Orbiting Seal") },
    liquid_shimmer: { Icon: Droplets, name: t("studio.animation.liquidShimmer", {}, "Liquid Shimmer") },
    heartbeat_pulse: { Icon: HeartPulse, name: t("studio.animation.heartbeatPulse", {}, "Heartbeat Pulse") },
    cyber_glitch: { Icon: Zap, name: t("studio.animation.cyberGlitch", {}, "Cyber Glitch") },
  };

  const effectsGradientOptions: Array<{ label: string; value: QRSettings['gradient_type'] }> = [
    { label: t("studio.effects.solid", {}, "Solid (No Effect)"), value: "Solid Color" },
    { label: t("studio.effects.verticalBlend", {}, "Vertical Blend"), value: "Vertical Gradient" },
    { label: t("studio.effects.horizontalBlend", {}, "Horizontal Blend"), value: "Horizontal Gradient" },
    { label: t("studio.effects.diagonalTlBr", {}, "Diagonal (TL ↘ BR)"), value: "Diagonal (TL to BR)" },
    { label: t("studio.effects.diagonalTrBl", {}, "Diagonal (TR ↙ BL)"), value: "Diagonal (TR to BL)" },
    { label: t("studio.effects.radialGlow", {}, "Radial Glow"), value: "Radial Gradient" },
  ];
  const isEffectsGradient = settings.gradient_type !== "Solid Color";

  return (
    <div className="space-y-6">
      {/* Kinetic Motion & Animated GIF (Option D) */}
      <div className="space-y-4 p-5 bg-surface-container-low/60 rounded-2xl border border-outline-variant/80 shadow-inner-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-bold text-on-surface flex items-center gap-2">
            <Film className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.animation.sectionTitle", {}, "Kinetic Motion & Animated GIF")}
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
            {activeAnimation !== "none"
              ? t("studio.animation.liveGifBadge", {}, "LIVE GIF")
              : t("studio.animation.staticBadge", {}, "Static")}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {ANIMATION_STYLES.map((style) => {
            const meta = animationMeta[style] || { Icon: Activity, name: style };
            const AnimIcon = meta.Icon;
            const isSelected = activeAnimation === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => {
                  updateSettings({ animation_style: style as any });
                  if (style !== "none") {
                    if (downloadFormat !== "GIF") setDownloadFormat("GIF");
                    if (!downloadSize || downloadSize > 1024) setDownloadSize(560);
                  }
                }}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all ${
                  isSelected
                    ? "bg-primary/10 border-primary text-primary font-bold shadow-sm"
                    : "border-outline-variant bg-white text-on-surface hover:bg-surface-container-highest"
                }`}
              >
                <AnimIcon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-xs leading-tight">{meta.name}</span>
              </button>
            );
          })}
        </div>

        {activeAnimation !== "none" && (
          <div className="space-y-2.5 pt-2 border-t border-outline-variant/50">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-on-surface">
                {t("studio.animation.speedLabel", {}, "Motion Cadence")}
              </span>
              {downloadFormat === "GIF" && (
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {t("studio.animation.gifExportReady", {}, "GIF export selected")}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1.5 bg-surface-container p-1 rounded-xl border border-outline-variant/40">
              {(
                [
                  ["slow", t("studio.animation.speedSlow", {}, "Slow (1.5s)")],
                  ["normal", t("studio.animation.speedNormal", {}, "Smooth (1.0s)")],
                  ["fast", t("studio.animation.speedFast", {}, "Fast (0.7s)")],
                ] as const
              ).map(([spd, label]) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => updateSettings({ animation_speed: spd })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                    animSpeed === spd
                      ? "bg-white text-primary shadow-sm ring-1 ring-black/5"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Invert Colors Toggle */}

      {/* Module Color Gradient Effect */}
      <div className="space-y-4 p-5 bg-surface-container-low/60 rounded-2xl border border-outline-variant/80 shadow-inner-sm">
        <div className="flex items-center justify-between">
          <div className="text-sm font-bold text-on-surface flex items-center gap-2">
            <Blend className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.effects.gradientTitle", {}, "Module Color Gradient Effect")}
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
            {isEffectsGradient ? t("studio.effects.activeGradient", {}, "Active Gradient") : t("studio.effects.solidFill", {}, "Solid Fill")}
          </span>
        </div>

        <select name="gradient_type_select" aria-label={t("studio.a11y.gradientTypeSelect")}
          value={settings.gradient_type}
          onChange={(e) => updateSettings({
            gradient_type: e.target.value as any,
            dots_color_end: e.target.value !== "Solid Color" && settings.dots_color_end === "#000000" && settings.dots_color === "#000000" ? "#52525b" : settings.dots_color_end
          })}
          className="w-full p-3 bg-white border border-outline-variant rounded-xl text-sm font-medium text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all appearance-none"
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24'%3E%3Cpath fill='%23666' d='m7 10 5 5 5-5z'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
        >
          {effectsGradientOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label.replace('\n', ' ')}
            </option>
          ))}
        </select>

        {/* Gradient Color Pickers & Live Preview */}
        {isEffectsGradient && (
          <div className="space-y-4 pt-3 border-t border-outline-variant/60">
            {/* Presets */}
            <div>
              <div className="text-xs font-bold text-on-surface-variant mb-2 block">{t("studio.effects.quickBlends", {}, "Quick Blends")}</div>
              <div className="flex flex-wrap gap-2">
                {GRADIENT_PRESETS.map(preset => {
                  const isSelected = settings.dots_color === preset.start && settings.dots_color_end === preset.end;
                  return (
                    <button
                      key={preset.name}
                      onClick={() => updateSettings({ dots_color: preset.start, dots_color_end: preset.end })}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${isSelected ? 'border-primary scale-110 shadow-sm' : 'border-transparent hover:scale-105'}`}
                      style={{ background: `linear-gradient(135deg, ${preset.start}, ${preset.end})` }}
                      title={preset.name}
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCustomGradient(!showCustomGradient)}
              className="text-xs font-semibold text-primary flex items-center gap-1 hover:underline"
            >
              {showCustomGradient ? t("studio.effects.hideCustom", {}, "Hide Custom Colors") : t("studio.effects.showCustom", {}, "Custom Colors...")}
            </button>

            {showCustomGradient && (
              <div className="space-y-4 p-3 bg-white rounded-xl border border-outline-variant">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <span className="text-xs font-bold text-on-surface uppercase tracking-wider">
                    {t("studio.effects.livePreview", {}, "Live Preview:")}
                  </span>
                  <div
                    className="w-full sm:w-64 h-6 rounded-lg border border-outline-variant shadow-inner transition-all duration-300"
                    style={{
                      background: settings.gradient_type === "Radial Gradient"
                        ? `radial-gradient(circle, ${settings.dots_color}, ${settings.dots_color_end})`
                        : settings.gradient_type === "Horizontal Gradient"
                          ? `linear-gradient(to right, ${settings.dots_color}, ${settings.dots_color_end})`
                          : settings.gradient_type === "Diagonal (TL to BR)"
                            ? `linear-gradient(135deg, ${settings.dots_color}, ${settings.dots_color_end})`
                            : settings.gradient_type === "Diagonal (TR to BL)"
                              ? `linear-gradient(225deg, ${settings.dots_color}, ${settings.dots_color_end})`
                              : `linear-gradient(to bottom, ${settings.dots_color}, ${settings.dots_color_end})`
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-on-surface-variant">{t("studio.effects.startColor", {}, "Start Color")}</div>
                    <div className="flex items-center gap-2.5">
                      <input name="gradient_start_color_picker" aria-label={t("studio.a11y.gradientStartColorPicker")}
                        type="color"
                        value={settings.dots_color}
                        onChange={(e) => updateSettings({ dots_color: e.target.value })}
                        className="w-10 h-10 rounded-xl cursor-pointer border border-outline-variant p-0.5 bg-surface"
                      />
                      <input name="gradient_start_color_hex" aria-label={t("studio.a11y.gradientStartColorHex")}
                        type="text"
                        value={settings.dots_color}
                        onChange={(e) => updateSettings({ dots_color: e.target.value })}
                        className="flex-1 p-2.5 border border-outline-variant rounded-xl bg-surface text-xs font-mono font-semibold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-on-surface-variant">{t("studio.effects.endColor", {}, "End Color")}</div>
                    <div className="flex items-center gap-2.5">
                      <input name="gradient_end_color_picker" aria-label={t("studio.a11y.gradientEndColorPicker")}
                        type="color"
                        value={settings.dots_color_end}
                        onChange={(e) => updateSettings({ dots_color_end: e.target.value })}
                        className="w-10 h-10 rounded-xl cursor-pointer border border-outline-variant p-0.5 bg-surface"
                      />
                      <input name="gradient_end_color_hex" aria-label={t("studio.a11y.gradientEndColorHex")}
                        type="text"
                        value={settings.dots_color_end}
                        onChange={(e) => updateSettings({ dots_color_end: e.target.value })}
                        className="flex-1 p-2.5 border border-outline-variant rounded-xl bg-surface text-xs font-mono font-semibold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Invert Colors Toggle */}
      <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl border border-outline-variant">
        <div>
          <div className="text-sm font-bold text-on-surface block">{t("studio.effects.invertColors", {}, "Invert Colors")}</div>
        </div>
        <button
          type="button"
          onClick={() => updateSettings({ invert_colors: !settings.invert_colors })}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.invert_colors ? "bg-primary" : "bg-on-surface-variant/30"
            }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.invert_colors ? "translate-x-6" : "translate-x-1"
              }`}
          />
        </button>
      </div>

      {/* Risograph CMYK Print Finish */}
      <div className="flex items-center justify-between gap-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant">
        <div className="space-y-0.5">
          <div className="text-sm font-bold text-on-surface flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("studio.effects.risographTitle", {}, "Risograph CMYK Print Shift")}</span>
          </div>
          <p className="text-xs text-on-surface-variant">
            {t("studio.effects.risographDesc", {}, "Layers offset cyan & magenta ink echoes behind crisp high-contrast modules.")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateSettings({ effect_risograph: !settings.effect_risograph })}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${settings.effect_risograph ? "bg-primary" : "bg-on-surface-variant/30"
            }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.effect_risograph ? "translate-x-6" : "translate-x-1"
              }`}
          />
        </button>
      </div>

      {/* Drop Shadow & Glow */}
      <div className="space-y-4 p-5 bg-surface-container-low/60 rounded-2xl border border-outline-variant/80">
        <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
          <Layers className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {t("studio.effects.shadowTitle", {}, "Drop Shadow & Glow Effect")}
        </div>
        {settings.bg_transparent && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            <Info className="w-4 h-4 text-amber-600 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("studio.effects.disabledTransparent", {}, "Disabled when background is transparent.")}</span>
          </div>
        )}
        <div className={`grid grid-cols-4 gap-3 transition-opacity duration-200 ${settings.bg_transparent ? "opacity-40 pointer-events-none" : ""}`}>
          {[
            { id: "none", name: t("studio.effects.noShadow", {}, "None") },
            { id: "soft", name: t("studio.effects.softShadow", {}, "Soft Ambient") },
            { id: "elevated", name: t("studio.effects.elevated", {}, "3D Shadow") },
            { id: "neon", name: t("studio.effects.neonGlow", {}, "Neon Glow") },
          ].map((s) => (
            <button
              key={s.id}
              disabled={settings.bg_transparent}
              onClick={() => {
                const newId = s.id as any;
                let newColor = settings.effect_shadow_color;
                if (newId === "neon" && (newColor.startsWith("#000000") || newColor.startsWith("rgba(0,0,0") || newColor === "#18181bee")) {
                  newColor = "rgba(0, 102, 255, 0.75)";
                } else if ((newId === "soft" || newId === "elevated") && (newColor.includes("0, 102, 255") || newColor === "#18181bee")) {
                  newColor = "#00000066";
                }
                updateSettings({ effect_shadow: newId, effect_shadow_color: newColor });
              }}
              className={`p-3 rounded-xl border flex flex-col items-center text-center tab-spring ${settings.effect_shadow === s.id
                ? "bg-primary/10 border-primary text-primary font-bold shadow-sm"
                : "border-outline-variant bg-white text-on-surface hover:bg-surface-container-highest"
                }`}
            >
              <span className="text-xs font-bold">{s.name}</span>
            </button>
          ))}
        </div>

        {settings.effect_shadow !== "none" && (
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCustomShadow(!showCustomShadow)}
              className="text-xs font-semibold text-primary flex items-center gap-1 hover:underline"
            >
              {showCustomShadow ? t("studio.effects.hideCustomShadow", {}, "Hide Custom Shadow") : t("studio.effects.showCustomShadow", {}, "Custom Shadow...")}
            </button>
            {showCustomShadow && (
              <div className="flex items-center gap-3 p-3 bg-surface rounded-xl border border-outline-variant">
                <div className="text-xs font-semibold text-on-surface-variant w-24">
                  {settings.effect_shadow === "neon" ? t("studio.effects.glowColor", {}, "Glow Color:") : t("studio.effects.shadowColor", {}, "Shadow Color:")}
                </div>
                <input name="effect_shadow_color_picker" aria-label={t("studio.a11y.shadowColorPicker")}
                  type="color"
                  value={settings.effect_shadow_color.slice(0, 7)}
                  onChange={(e) => updateSettings({ effect_shadow_color: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer border border-outline-variant p-0.5 bg-white"
                />
                <input name="effect_shadow_color_hex" aria-label={t("studio.a11y.shadowColorHex")}
                  type="text"
                  value={settings.effect_shadow_color}
                  onChange={(e) => updateSettings({ effect_shadow_color: e.target.value })}
                  className="flex-1 p-2 text-xs border border-outline-variant rounded-lg bg-white font-mono"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Canvas Outer Corner Radius */}
      <div className="space-y-3 border-t border-outline-variant pt-6">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2 flex-wrap">
            <SquareRoundCorner className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("studio.effects.cornerRounding", {}, "Canvas Corner Rounding")}</span>
            {settings.canvas_border_width > 0 && (
              <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold border border-primary/20">
                {t("studio.effects.syncAccent", {}, "Syncs with Accent Border")}
              </span>
            )}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg shrink-0">
            {settings.canvas_radius}px
          </span>
        </div>
        <Slider min="0"
          max="40"
          name="canvas_radius_slider"
          aria-label={t("studio.a11y.canvasRadiusSlider")}
          value={settings.canvas_radius}
          onChange={(val) => updateSettings({ canvas_radius: val, canvas_border_radius: val })}
        />
        <div className="flex justify-between text-[11px] text-on-surface-variant font-semibold px-1">
          <span>{t("studio.effects.sharp", {}, "0px (Sharp)")}</span>
          <span>{t("studio.effects.standard", {}, "16px (Standard)")}</span>
          <span>{t("studio.effects.maxRound", {}, "40px (Max Round)")}</span>
        </div>
      </div>

      {/* Canvas Outer Border */}
      <div className="space-y-4 border-t border-outline-variant pt-6">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <Square className="w-[18px] h-[18px] text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t("studio.effects.outerBorder", {}, "Outer Accent Border")}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
            {t("studio.effects.widthPx", { width: settings.canvas_border_width }, `${settings.canvas_border_width}px Width`)}
          </span>
        </div>
        <Slider min="0"
          max="10"
          name="canvas_border_width_slider"
          aria-label={t("studio.a11y.canvasBorderWidthSlider")}
          value={settings.canvas_border_width}
          onChange={(val) => updateSettings({ canvas_border_width: val })}
        />
        {settings.canvas_border_width > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="text-xs font-semibold text-on-surface-variant w-24">{t("studio.effects.borderColor", {}, "Border Color:")}</div>
              <input name="canvas_border_color_picker" aria-label={t("studio.a11y.borderColorPicker")}
                type="color"
                value={settings.canvas_border_color}
                onChange={(e) => updateSettings({ canvas_border_color: e.target.value })}
                className="w-10 h-10 rounded-lg cursor-pointer border border-outline-variant p-0.5 bg-white shrink-0"
              />
              <input name="canvas_border_color_hex" aria-label={t("studio.a11y.borderColorHex")}
                type="text"
                value={settings.canvas_border_color}
                onChange={(e) => updateSettings({ canvas_border_color: e.target.value })}
                className="flex-1 p-2 text-xs border border-outline-variant rounded-lg bg-white font-mono uppercase"
              />
            </div>
            <p className="text-[11px] font-semibold text-on-surface-variant bg-surface-container-low p-2.5 rounded-xl border border-outline-variant/60 flex items-center gap-2 shadow-2xs">
              <Info className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("studio.effects.borderInfo", {}, "Curves match your Canvas Corner Rounding.")}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
