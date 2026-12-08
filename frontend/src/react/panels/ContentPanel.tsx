import { useState, useEffect } from "react";
import {
  AlignLeft,
  Bitcoin,
  Calendar,
  Contact,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutGrid,
  Lightbulb,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  QrCode,
  Share2,
  Star,
  Upload,
  Wifi,
  Zap,
} from "lucide-react";
import { useQRStore } from "@/store/useQRStore";
import { useTranslation } from "@/i18n/useTranslation";
import {
  UrlForm, TextForm, PhoneForm, SmsForm, WhatsAppForm, EmailForm, VCardForm,
  WifiForm, LocationForm, EventForm, UpiForm, CryptoForm, PaypalForm,
  AppStoreForm, GooglePlayForm, SocialForm, GoogleReviewForm
} from "@/components/generator/forms/ContentForms";

const contentCategoryDefs = [
  {
    id: "essentials",
    titleKey: "essentials",
    title: "Essentials",
    Icon: Zap,
    items: [
      { id: "url",   labelKey: "url",   label: "URL",    Icon: Link2 },
      { id: "text",  labelKey: "text",  label: "Text",   Icon: AlignLeft },
      { id: "wifi",  labelKey: "wifi",  label: "Wi-Fi",  Icon: Wifi },
      { id: "vcard", labelKey: "vcard", label: "vCard",  Icon: Contact },
      { id: "email", labelKey: "email", label: "Email",  Icon: Mail },
      { id: "phone", labelKey: "phone", label: "Phone",  Icon: Phone },
    ]
  },
  {
    id: "messagingApps",
    titleKey: "messagingApps",
    title: "Messaging & Apps",
    Icon: LayoutGrid,
    items: [
      { id: "whatsapp",      labelKey: "whatsapp",     label: "WhatsApp",      Icon: MessageCircle },
      { id: "sms",           labelKey: "sms",          label: "SMS",           Icon: MessageSquare },
      { id: "social",        labelKey: "social",       label: "Socials",       Icon: Share2 },
      { id: "google_review", labelKey: "googleReview", label: "Google Review", Icon: Star },
      { id: "appstore",      labelKey: "appstore",     label: "App Store",     Icon: LayoutGrid },
      { id: "googleplay",    labelKey: "googleplay",   label: "Play Store",    Icon: Play },
    ]
  },
  {
    id: "locationEvents",
    titleKey: "locationEvents",
    title: "Location & Events",
    Icon: MapPin,
    items: [
      { id: "location", labelKey: "location", label: "Location", Icon: MapPin },
      { id: "event",    labelKey: "event",    label: "Event",    Icon: Calendar },
    ]
  },
  {
    id: "payments",
    titleKey: "payments",
    title: "Payments & Batch",
    Icon: CreditCard,
    items: [
      { id: "upi",    labelKey: "upi",    label: "UPI Pay",   Icon: Landmark },
      { id: "crypto", labelKey: "crypto", label: "Crypto",    Icon: Bitcoin },
      { id: "paypal", labelKey: "paypal", label: "PayPal",    Icon: CreditCard },
      { id: "batch",  labelKey: "batch",  label: "Batch CSV", Icon: FileSpreadsheet, comingSoon: true },
    ]
  }
];

export function ContentPanel() {
  const { t } = useTranslation();
  const { 
    settings, 
    updateSettings,
    batchCsvRows,
    batchCsvHeaders,
    batchDataColumn,
    batchFilenameColumn,
    setBatchData,
    updateBatchColumn
  } = useQRStore();
  
  const [contentCategoryTab, setContentCategoryTab] = useState<string>('essentials');

  useEffect(() => {
    const activeCategory = contentCategoryDefs.find(c => c.items.some(i => i.id === settings.contentType));
    if (activeCategory) {
      setContentCategoryTab(activeCategory.id);
    }
  }, [settings.contentType]);

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter(l => l.trim() !== '');
    if (lines.length < 2) return;
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const rows: Record<string, string>[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(v => v.trim().replace(/^"|"$/g, ''));
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = values[idx] || '';
      });
      rows.push(row);
    }
    
    const dataCol = headers.includes('Data') ? 'Data' : (headers.includes('URL') ? 'URL' : headers[0]);
    const fileCol = headers.includes('Filename') ? 'Filename' : (headers.includes('Name') ? 'Name' : '');
    setBatchData(rows, headers, dataCol, fileCol);
  };

  const downloadSampleCSV = () => {
    const csvContent = "Filename,Data\nSKU_1001,https://example.com/sku/1001\nSKU_1002,https://example.com/sku/1002\nSKU_1003,https://example.com/sku/1003";
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_qr_batch.csv";
    a.click();
    URL.revokeObjectURL(url);
  };


  return (
    <div className="space-y-5">
      {/* Content Type Selector */}
      <div className="space-y-3.5">
        {/* Category Tabs — wrapping clean segmented track with zero horizontal clipping */}
        <div className="flex flex-wrap gap-1 p-1 bg-surface-container rounded-xl border border-outline-variant/60">
          {contentCategoryDefs.map((cat) => {
            const categoryTitle = t(`studio.content.categories.${cat.titleKey}`, {}, cat.title);
            const isTabActive = contentCategoryTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setContentCategoryTab(cat.id)}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap outline-none ${
                  isTabActive
                    ? "text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-on-surface/[0.04]"
                }`}
              >
                {isTabActive && (
                  <div className="absolute inset-0 bg-surface-container-lowest shadow-xs ring-1 ring-on-surface/10 rounded-lg transition-all duration-200" />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <cat.Icon className={`w-3.5 h-3.5 shrink-0 ${isTabActive ? "text-accent" : ""}`} strokeWidth={1.75} aria-hidden="true" />
                  {categoryTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Category Items */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {contentCategoryDefs
            .find(c => c.id === contentCategoryTab)
            ?.items
            .map(type => {
              const isSelected = settings.contentType === type.id;
              const typeLabel = t(`studio.content.types.${type.labelKey}`, {}, type.label);
              return (
                <button
                  key={type.id}
                  type="button"
                  disabled={(type as any).comingSoon}
                  onClick={() => updateSettings({ contentType: type.id as any, contentData: "" })}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border transition-colors outline-none font-semibold text-xs sm:text-sm ${
                    (type as any).comingSoon
                      ? "opacity-55 cursor-not-allowed bg-surface-container-low border-outline-variant/50 text-on-surface-variant"
                      : isSelected
                        ? "border-accent bg-accent-soft/70 text-on-surface ring-1 ring-accent/25"
                        : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <type.Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-accent" : ""}`} strokeWidth={1.75} aria-hidden="true" />
                    <span className="truncate">{typeLabel}</span>
                  </div>
                  {(type as any).comingSoon && (
                    <span className="text-[9px] font-bold bg-surface-container text-on-surface-variant px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 border border-outline-variant">
                      {t("studio.download.soon", {}, "Soon")}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* Localized Beginner Hint */}
      {!settings.contentData && (
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-accent-soft/60 border border-accent/20 text-xs sm:text-sm">
          <Lightbulb className="w-4 h-4 text-accent mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-on-surface-variant leading-relaxed">
            {t(
              `studio.content.hints.${settings.contentType === "url" || settings.contentType === "text" || settings.contentType === "wifi" || settings.contentType === "vcard" || settings.contentType === "whatsapp" || settings.contentType === "email" ? settings.contentType : "default"}`
            )}
          </p>
        </div>
      )}

      {/* Input Form Section (flattened inside primary studio panel) */}
      <div className="pt-5 border-t border-outline-variant/70 space-y-5">
        {settings.contentType === "url" && <UrlForm />}
        {settings.contentType === "text" && <TextForm />}
        {settings.contentType === "phone" && <PhoneForm />}
        {settings.contentType === "sms" && <SmsForm />}
        {settings.contentType === "whatsapp" && <WhatsAppForm />}
        {settings.contentType === "email" && <EmailForm />}
        {settings.contentType === "vcard" && <VCardForm />}
        {settings.contentType === "wifi" && <WifiForm />}
        {settings.contentType === "location" && <LocationForm />}
        {settings.contentType === "event" && <EventForm />}
        {settings.contentType === "upi" && <UpiForm />}
        {settings.contentType === "crypto" && <CryptoForm />}
        {settings.contentType === "paypal" && <PaypalForm />}
        {settings.contentType === "appstore" && <AppStoreForm />}
        {settings.contentType === "googleplay" && <GooglePlayForm />}
        {settings.contentType === "social" && <SocialForm />}
        {settings.contentType === "google_review" && <GoogleReviewForm />}

        {settings.contentType === "batch" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base text-on-surface font-bold">{t("studio.forms.batch.heading")}</h3>
              <p className="text-on-surface-variant text-xs mt-1">
                {t("studio.forms.batch.sub")}
              </p>
            </div>

            <div className="space-y-3">
              <div className="section-label flex justify-between items-center mb-1">
                <span className="font-bold flex items-center gap-1.5"><Upload className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />{t("studio.forms.batch.uploadCsv")}</span>
                <button type="button" onClick={downloadSampleCSV} className="text-xs text-primary font-bold hover:underline">{t("studio.forms.batch.downloadSample")}</button>
              </div>
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-outline-variant hover:border-primary/40 rounded-3xl p-8 bg-surface/40 hover:bg-primary/5 transition-all cursor-pointer relative group overflow-hidden">
                <input name="batch_csv_upload" aria-label={t("studio.a11y.csvUpload")} type="file" accept=".csv" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 5 * 1024 * 1024) {
                      alert(t("studio.forms.batch.fileTooLarge"));
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = (e) => parseCSV(e.target?.result as string);
                    reader.readAsText(file);
                  }
                }} className="absolute inset-0 opacity-0 cursor-pointer z-10" />

                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center shadow-sm">
                    <FileSpreadsheet className="w-6 h-6 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-on-surface">{batchCsvRows.length > 0 ? t("studio.forms.batch.rowsLoaded", { count: batchCsvRows.length }) : t("studio.forms.batch.selectCsvPrompt")}</p>
                    <p className="text-xs text-on-surface-variant mt-1">{batchCsvRows.length > 0 ? t("studio.forms.batch.clickReplace") : t("studio.forms.batch.maxRowsHint")}</p>
                  </div>
                </div>
              </div>
            </div>

            {batchCsvRows.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-outline-variant">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-on-surface-variant">{t("studio.forms.batch.dataColumnLabel")}</div>
                    <select name="batch_data_column" aria-label={t("studio.a11y.batchDataColSelect")} value={batchDataColumn} onChange={(e) => updateBatchColumn('data', e.target.value)} className="w-full p-2.5 bg-white border border-outline-variant rounded-xl text-sm outline-none focus:border-primary">
                      <option value="">{t("studio.forms.batch.selectColumnOption")}</option>
                      {batchCsvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-on-surface-variant">{t("studio.forms.batch.filenameColumnLabel")}</div>
                    <select name="batch_filename_column" aria-label={t("studio.a11y.batchFilenameColSelect")} value={batchFilenameColumn} onChange={(e) => updateBatchColumn('filename', e.target.value)} className="w-full p-2.5 bg-white border border-outline-variant rounded-xl text-sm outline-none focus:border-primary">
                      <option value="">{t("studio.forms.batch.autoFilenameOption")}</option>
                      {batchCsvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                </div>

                <div className="rounded-xl border border-outline-variant overflow-hidden">
                  <div className="bg-surface-container-low px-4 py-2 border-b border-outline-variant text-xs font-bold flex justify-between">
                    <span>{t("studio.forms.batch.dataPreview")}</span>
                    <span className="text-primary">{t("studio.forms.batch.totalRowsCount", { count: batchCsvRows.length })}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-surface">
                          {batchCsvHeaders.map(h => (
                            <th key={h} className="p-2 border-b border-outline-variant font-semibold text-on-surface-variant whitespace-nowrap">
                              <span className="inline-flex items-center gap-1">
                                <span>{h}</span>
                                {h === batchDataColumn && <QrCode className="w-3 h-3 text-primary shrink-0" strokeWidth={2} aria-hidden="true" />}
                                {h === batchFilenameColumn && <FileText className="w-3 h-3 text-primary shrink-0" strokeWidth={2} aria-hidden="true" />}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {batchCsvRows.slice(0, 5).map((row, i) => (
                          <tr key={i} className="border-b border-outline-variant/30 hover:bg-surface-container-lowest">
                            {batchCsvHeaders.map(h => (
                              <td key={h} className="p-2 truncate max-w-[150px]" title={row[h]}>{row[h]}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
