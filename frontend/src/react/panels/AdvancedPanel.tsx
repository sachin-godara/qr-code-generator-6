import { useQRStore } from "@/store/useQRStore";
import { Slider } from "@/components/ui/Slider";
import { ScannabilityAlert } from "@/components/ui/ScannabilityAlert";
import { useTranslation } from "@/i18n/useTranslation";

export function AdvancedPanel() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();

  return (
    <div className="bg-surface-container-lowest p-gutter rounded-2xl border border-outline-variant shadow-sm space-y-8">
      <div>
        <h3 className="font-headline-sm text-on-surface font-bold">{t("studio.tabHeadlines.advanced_title", {}, "Advanced Engine Settings")}</h3>
      </div>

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
          message={t("studio.advanced.testScanRecommended", {}, "Test scan recommended")}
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
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">grid_view</span>
            {t("studio.advanced.boxSize", {}, "Module Size (Resolution)")}
          </div>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
            {settings.box_size ?? 10}px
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
      </div>

      {/* Background Image Controls */}
      <div className="space-y-3 border-t border-outline-variant pt-6">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">image</span>
            {t("studio.effects.bgImage")}
          </div>
          {settings.bg_image && (
            <button
              type="button"
              onClick={() => updateSettings({ bg_image: null, bg_image_opacity: 100 })}
              className="text-xs font-semibold text-error hover:bg-error/10 px-2 py-0.5 rounded transition-colors"
            >
              {t("studio.advanced.removeImage", {}, "Remove")}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 border border-outline-variant rounded-xl bg-surface hover:bg-surface-variant transition-colors relative h-12 flex items-center justify-center overflow-hidden">
            <input name="input_field_31fcdcb5" aria-label="Input Field"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    updateSettings({ bg_image: ev.target?.result as string, bg_image_opacity: 100 });
                  };
                  reader.readAsDataURL(file);
                }
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <span className="text-sm font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
              {settings.bg_image ? t("studio.advanced.changeBackground", {}, "Change Background") : t("studio.advanced.uploadBackground", {}, "Upload Background")}
            </span>
          </div>
        </div>
        {settings.bg_image && (
          <div className="mt-3 bg-surface-container rounded-xl p-3 border border-outline-variant/30 shadow-sm space-y-3">
            <div>
              <div className="flex justify-between items-center mb-2">
                <div className="text-xs font-semibold text-on-surface">{t("studio.effects.opacity")}</div>
                <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">{settings.bg_image_opacity ?? 100}%</span>
              </div>
              <input name="input_field_561c5cfb" aria-label="Input Field"
                type="range"
                min="10"
                max="100"
                step="5"
                value={settings.bg_image_opacity ?? 100}
                onChange={(e) => updateSettings({ bg_image_opacity: parseInt(e.target.value) })}
                className="w-full accent-primary h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Blend Mode Selection */}
            <div className="pt-2 border-t border-outline-variant/30 space-y-1.5">
              <div className="flex justify-between items-center">
                <div className="text-xs font-semibold text-on-surface">{t("studio.effects.blendMode", {}, "Blend Mode")}</div>
                <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md uppercase">
                  {settings.bg_blend_mode ?? "normal"}
                </span>
              </div>
              <select
                name="bg_blend_mode_select"
                aria-label="Background Blend Mode"
                value={settings.bg_blend_mode ?? "normal"}
                onChange={(e) => updateSettings({ bg_blend_mode: e.target.value as any })}
                className="w-full p-2.5 bg-white border border-outline-variant rounded-xl text-xs font-medium text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all appearance-none"
                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24'%3E%3Cpath fill='%23666' d='m7 10 5 5 5-5z'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
              >
                <option value="normal">{t("studio.effects.blendNormal", {}, "Normal")}</option>
                <option value="multiply">{t("studio.effects.blendMultiply", {}, "Multiply")}</option>
                <option value="screen">{t("studio.effects.blendScreen", {}, "Screen")}</option>
                <option value="overlay">{t("studio.effects.blendOverlay", {}, "Overlay")}</option>
                <option value="soft_light">{t("studio.effects.blendSoftLight", {}, "Soft Light")}</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
