import { useState } from "react";
import {
  Briefcase,
  Calendar,
  Crown,
  Film,
  GraduationCap,
  LayoutGrid,
  Megaphone,
  Share2,
  Store,
  Utensils,
  Wifi,
} from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { PRESET_TEMPLATES } from "@/data/templates";
import { StylePreviewCard } from "@/components/previews/StylePreviewCard";
import { useTranslation } from "@/i18n/useTranslation";

export function TemplatesPanel() {
  const { t } = useTranslation();
  const { settings, applyTemplate } = useQRStore();
  const { downloadFormat, downloadSize, setDownloadFormat, setDownloadSize } = useDownloadStore();
  const [activeTemplateCategory, setActiveTemplateCategory] = useState<string>("All");

  const TEMPLATE_CATEGORIES = [
    { id: "All", name: t("studio.templateCategories.all") || "All", Icon: LayoutGrid },
    { id: "Animated GIF", name: t("studio.templateCategories.gif", {}, "GIF"), Icon: Film },
    { id: "WiFi", name: t("studio.templateCategories.wifi") || "Wi-Fi", Icon: Wifi },
    { id: "Business", name: t("studio.templateCategories.business") || "Business", Icon: Briefcase },
    { id: "Marketing", name: t("studio.templateCategories.marketing") || "Marketing", Icon: Megaphone },
    { id: "Restaurant", name: t("studio.templateCategories.restaurant") || "Restaurant", Icon: Utensils },
    { id: "Events", name: t("studio.templateCategories.events") || "Events", Icon: Calendar },
    { id: "Social", name: t("studio.templateCategories.social") || "Social", Icon: Share2 },
    { id: "Retail", name: t("studio.templateCategories.retail") || "Retail", Icon: Store },
    { id: "Education", name: t("studio.templateCategories.education") || "Education", Icon: GraduationCap },
    { id: "Premium", name: t("studio.templateCategories.premium") || "Premium", Icon: Crown },
  ];

  const filteredTemplates = PRESET_TEMPLATES.filter(t =>
    t.name === "None" || activeTemplateCategory === "All" || t.category === activeTemplateCategory
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 p-1 bg-surface-container-low rounded-xl mb-2 border border-outline-variant/40">
        {TEMPLATE_CATEGORIES.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveTemplateCategory(cat.id)}
            className={`relative px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-200 flex items-center justify-center outline-none cursor-pointer ${activeTemplateCategory === cat.id
                ? "text-primary"
                : "text-on-surface-variant hover:text-on-surface hover:bg-black/5"
              }`}
          >
            {activeTemplateCategory === cat.id && (
              <div className="absolute inset-0 bg-white shadow-sm ring-1 ring-black/5 rounded-lg transition-all duration-200" />
            )}
            <div className="relative z-10 flex items-center gap-1.5">
              <cat.Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{cat.name}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5 max-h-[600px] overflow-y-auto px-3.5 pt-3.5 pb-6 custom-scrollbar">
        {filteredTemplates.map((template) => {
          const cleanName = template.name.toLowerCase().replace(/\s+/g, "_");
          const isSelected = Object.keys(template.settings).every(
            (key) => settings[key as keyof typeof settings] === template.settings[key as keyof typeof template.settings]
          );

          return (
            <StylePreviewCard
              key={template.name}
              title={template.name}
              isSelected={isSelected}
              onClick={() => {
                applyTemplate(template.settings);
                const tplAnim = template.settings.animation_style;
                if (tplAnim && tplAnim !== "none") {
                  if (downloadFormat !== "GIF") setDownloadFormat("GIF");
                  if (!downloadSize || downloadSize > 1024) setDownloadSize(560);
                } else if (template.name === "None" && downloadFormat === "GIF") {
                  setDownloadFormat("PNG");
                }
              }}
            >
              <div className="relative w-full h-full group/template">
                <img
                  src={`/previews/templates/${cleanName}.png?v=8`}
                  alt={`${template.name} QR code template`}
                  loading="lazy"
                  width={120}
                  height={120}
                  className="w-full h-full object-contain p-2.5 transition-transform duration-300 group-hover/template:scale-[1.03]"
                  style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.12))" }}
                />
                {template.settings.animation_style && template.settings.animation_style !== "none" && (
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-primary text-white text-[9px] font-extrabold tracking-wider shadow-sm">
                    GIF
                  </span>
                )}
              </div>
            </StylePreviewCard>
          );
        })}
      </div>
    </div>
  );
}
