import { useState, useEffect } from "react";
import {
  AlignLeft,
  Banknote,
  Barcode,
  Bitcoin,
  Calendar,
  Contact,
  CreditCard,
  Euro,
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
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { Select } from "@/components/ui/Select";
import { parseCsvStrict, buildSampleBatchCsv, BATCH_MAX_ROWS } from "@/utils/csvParser";
import {
  UrlForm, TextForm, PhoneForm, SmsForm, WhatsAppForm, EmailForm, VCardForm,
  WifiForm, LocationForm, EventForm, UpiForm, SepaForm, PixForm, CryptoForm, PaypalForm,
  AppStoreForm, GooglePlayForm, SocialForm, GoogleReviewForm, Gs1Form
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
      { id: "gs1",           labelKey: "gs1",          label: "GS1 Link",      Icon: Barcode },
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
      { id: "sepa",   labelKey: "sepa",   label: "SEPA EPC",  Icon: Euro },
      { id: "pix",    labelKey: "pix",    label: "Pix BR",    Icon: Banknote },
      { id: "crypto", labelKey: "crypto", label: "Crypto",    Icon: Bitcoin },
      { id: "paypal", labelKey: "paypal", label: "PayPal",    Icon: CreditCard },
      { id: "batch",  labelKey: "batch",  label: "Batch CSV", Icon: FileSpreadsheet },
    ]
  }
];

export function ContentPanel({ effectiveContentType }: { effectiveContentType?: string } = {}) {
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

  const activeContentType = effectiveContentType || settings.contentType;
  const [contentCategoryTab, setContentCategoryTab] = useState<string>(() => {
    const activeCategory = contentCategoryDefs.find(c => c.items.some(i => i.id === activeContentType));
    return activeCategory ? activeCategory.id : 'essentials';
  });

  useEffect(() => {
    const activeCategory = contentCategoryDefs.find(c => c.items.some(i => i.id === activeContentType));
    if (activeCategory) {
      setContentCategoryTab(activeCategory.id);
    }
  }, [activeContentType]);

  const [csvCapNotice, setCsvCapNotice] = useState<{ total: number; max: number } | null>(null);

  const parseCSV = (text: string) => {
    const { headers, rows, totalParsedRows, truncatedToLimit } = parseCsvStrict(text);
    if (headers.length === 0 || rows.length === 0) {
      setCsvCapNotice(null);
      return;
    }
    setCsvCapNotice(truncatedToLimit ? { total: totalParsedRows, max: BATCH_MAX_ROWS } : null);

    const dataCol = headers.includes('Data')
      ? 'Data'
      : headers.includes('Destination_URL')
        ? 'Destination_URL'
        : headers.includes('URL')
          ? 'URL'
          : headers[0];
    const fileCol = headers.includes('Filename') ? 'Filename' : (headers.includes('Name') ? 'Name' : '');
    setBatchData(rows, headers, dataCol, fileCol);
  };

  const downloadSampleCSV = () => {
    const csvContent = buildSampleBatchCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_qr_batch.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };


  return (
    <div className="space-y-5">
      {/* Content Type Selector */}
      <div className="space-y-3.5">
        {/* Category Tabs — Unified Underline Tabs */}
        <UnderlineTabs
          activeId={contentCategoryTab}
          onChange={(id) => setContentCategoryTab(id)}
          tabs={contentCategoryDefs.map((cat) => ({
            id: cat.id,
            label: t(`studio.content.categories.${cat.titleKey}`, {}, cat.title),
            Icon: cat.Icon,
          }))}
        />

        {/* Category Items */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {contentCategoryDefs
            .find(c => c.id === contentCategoryTab)
            ?.items
            .map(type => {
              const isSelected = activeContentType === type.id;
              const typeLabel = t(`studio.content.types.${type.labelKey}`, {}, type.label);
              return (
                <button
                  key={type.id}
                  type="button"
                  disabled={(type as any).comingSoon}
                  onClick={() => updateSettings({ contentType: type.id as any, contentData: "" })}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-md border transition-colors outline-none font-semibold text-xs sm:text-sm cursor-pointer ${
                    (type as any).comingSoon
                      ? "opacity-55 cursor-not-allowed bg-surface-container-low border-outline-variant/50 text-on-surface-variant"
                      : isSelected
                        ? "border-primary bg-[#f4f4f2] text-on-surface ring-1 ring-primary/15"
                        : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <type.Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-primary" : ""}`} strokeWidth={1.75} aria-hidden="true" />
                    <span className="truncate">{typeLabel}</span>
                  </div>
                  {(type as any).comingSoon && (
                    <span className="text-[10.5px] font-mono font-semibold bg-surface-container text-on-surface-variant px-1.5 py-0.5 rounded-sm uppercase tracking-wider shrink-0 border border-outline-variant">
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
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-surface-container-low/70 border border-outline-variant text-xs sm:text-sm">
          <Lightbulb className="w-4 h-4 text-on-surface mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-on-surface-variant leading-relaxed">
            {t(
              `studio.content.hints.${activeContentType === "url" || activeContentType === "text" || activeContentType === "wifi" || activeContentType === "vcard" || activeContentType === "whatsapp" || activeContentType === "email" ? activeContentType : "default"}`
            )}
          </p>
        </div>
      )}

      {/* Input Form Section (flattened inside primary studio panel) */}
      <div className="pt-5 border-t border-outline-variant/70 space-y-5">
        {activeContentType === "url" && <UrlForm />}
        {activeContentType === "text" && <TextForm />}
        {activeContentType === "phone" && <PhoneForm />}
        {activeContentType === "sms" && <SmsForm />}
        {activeContentType === "whatsapp" && <WhatsAppForm />}
        {activeContentType === "email" && <EmailForm />}
        {activeContentType === "vcard" && <VCardForm />}
        {activeContentType === "wifi" && <WifiForm />}
        {activeContentType === "location" && <LocationForm />}
        {activeContentType === "event" && <EventForm />}
        {activeContentType === "upi" && <UpiForm />}
        {activeContentType === "sepa" && <SepaForm />}
        {activeContentType === "pix" && <PixForm />}
        {activeContentType === "crypto" && <CryptoForm />}
        {activeContentType === "paypal" && <PaypalForm />}
        {activeContentType === "appstore" && <AppStoreForm />}
        {activeContentType === "googleplay" && <GooglePlayForm />}
        {activeContentType === "social" && <SocialForm />}
        {activeContentType === "google_review" && <GoogleReviewForm />}
        {activeContentType === "gs1" && <Gs1Form />}

        {activeContentType === "batch" && (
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
              <div className="flex flex-col items-center justify-center border border-dashed border-outline hover:border-primary rounded-lg p-6 bg-surface-container-low/40 hover:bg-surface-container-low/70 transition-colors cursor-pointer relative group overflow-hidden">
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

                <div className="flex flex-col items-center gap-2 text-center">
                  <FileSpreadsheet className="w-6 h-6 text-on-surface shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{batchCsvRows.length > 0 ? t("studio.forms.batch.rowsLoaded", { count: batchCsvRows.length }) : t("studio.forms.batch.selectCsvPrompt")}</p>
                    <p className="text-xs text-on-surface-variant mt-1">{batchCsvRows.length > 0 ? t("studio.forms.batch.clickReplace") : t("studio.forms.batch.maxRowsHint")}</p>
                  </div>
                </div>
              </div>
            </div>

            {batchCsvRows.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-outline-variant">
                {csvCapNotice && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs text-on-surface" role="status">
                    {t(
                      "studio.forms.batch.rowsCappedNotice",
                      { total: csvCapNotice.total, max: csvCapNotice.max },
                      `Found ${csvCapNotice.total} rows — loaded first ${csvCapNotice.max} rows (maximum per ZIP archive).`
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label={t("studio.forms.batch.dataColumnLabel")}
                    name="batch_data_column"
                    aria-label={t("studio.a11y.batchDataColSelect")}
                    value={batchDataColumn}
                    onChange={(e) => updateBatchColumn('data', e.target.value)}
                  >
                    <option value="">{t("studio.forms.batch.selectColumnOption")}</option>
                    {batchCsvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                  </Select>
                  <Select
                    label={t("studio.forms.batch.filenameColumnLabel")}
                    name="batch_filename_column"
                    aria-label={t("studio.a11y.batchFilenameColSelect")}
                    value={batchFilenameColumn}
                    onChange={(e) => updateBatchColumn('filename', e.target.value)}
                  >
                    <option value="">{t("studio.forms.batch.autoFilenameOption")}</option>
                    {batchCsvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                  </Select>
                </div>

                <div className="rounded-lg border border-outline-variant overflow-hidden">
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
