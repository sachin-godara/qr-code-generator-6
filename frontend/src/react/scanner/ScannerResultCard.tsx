import React from 'react';
import {
  Check,
  AlertTriangle,
  ShieldCheck,
  ExternalLink,
  Copy,
  Wifi,
  Eye,
  EyeOff,
  Key,
  User,
  Download,
  Phone,
  Mail,
  MessageSquare,
  MapPin,
  Calendar,
  CreditCard,
  FileText,
  ChevronDown,
  Share2,
  ArrowRight,
  RefreshCw,
  ScanLine,
  Loader2,
} from 'lucide-react';
import { formatBarcodeLabel, formatICSDate, type ParsedQRType } from './scannerUtils';
import type { QRScannerEngine } from './useQRScannerEngine';

export function ScannerResultCard({ engine }: { engine: QRScannerEngine }) {
  const {
    t,
    locale,
    scanResult,
    parsedData,
    detectedMatches,
    activeMatchIndex,
    selectDetectedMatch,
    copyToClipboard,
    isResolvingUrl,
    resolvedUrlInfo,
    resolveUrlError,
    handleCheckShortenerDestination,
    localOnly,
    showPassword,
    setShowPassword,
    showOtpSecret,
    setShowOtpSecret,
    downloadVCardFile,
    downloadIcsFile,
    safePaymentHref,
    showRawJson,
    setShowRawJson,
    hasDedicatedPrimaryAction,
    canNativeShare,
    copiedInline,
    handleShareResult,
    getStudioUrl,
    resetScanner,
    decodeDurationMs,
    decodeSource,
  } = engine;

  if (!scanResult || !parsedData) return null;

  const getTypeMeta = (type?: ParsedQRType) => {
    switch (type) {
      case 'url':
        return { label: t('scanner.badges.websiteLink'), icon: <ExternalLink size={14} strokeWidth={1.75} /> };
      case 'whatsapp':
        return { label: t('scanner.badges.whatsappChat'), icon: <MessageSquare size={14} strokeWidth={1.75} /> };
      case 'wifi':
        return { label: t('scanner.badges.wifiCredentials'), icon: <Wifi size={14} strokeWidth={1.75} /> };
      case 'vcard':
        return { label: t('scanner.badges.contactCard'), icon: <User size={14} strokeWidth={1.75} /> };
      case 'email':
        return { label: t('scanner.badges.emailAddress'), icon: <Mail size={14} strokeWidth={1.75} /> };
      case 'phone':
        return { label: t('scanner.badges.phoneNumber'), icon: <Phone size={14} strokeWidth={1.75} /> };
      case 'sms':
        return { label: t('scanner.badges.smsMessage'), icon: <MessageSquare size={14} strokeWidth={1.75} /> };
      case 'geo':
        return { label: t('scanner.badges.mapLocation'), icon: <MapPin size={14} strokeWidth={1.75} /> };
      case 'event':
        return { label: t('scanner.badges.calendarEvent'), icon: <Calendar size={14} strokeWidth={1.75} /> };
      case 'otpauth':
        return { label: t('scanner.badges.otpAuth'), icon: <Key size={14} strokeWidth={1.75} /> };
      case 'payment':
        return { label: t('scanner.badges.paymentQr'), icon: <CreditCard size={14} strokeWidth={1.75} /> };
      case 'barcode':
        return { label: t('scanner.badges.barcodeItem'), icon: <ScanLine size={14} strokeWidth={1.75} /> };
      default:
        return { label: t('scanner.badges.plainText'), icon: <FileText size={14} strokeWidth={1.75} /> };
    }
  };

  return (
            <div className="flex flex-col gap-4">
              {/* Compact Multi-QR Selector Strip (only when >1 code detected) */}
              {detectedMatches.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                    {t('scanner.multiQrFound').replace('{count}', String(detectedMatches.length))}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {detectedMatches.map((m, idx) => (
                      <button
                        key={`${m.format}-${idx}`}
                        type="button"
                        onClick={() => selectDetectedMatch(idx)}
                        className={`px-2.5 py-1 rounded-sm font-mono text-[11px] border transition-colors cursor-pointer ${
                          activeMatchIndex === idx
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-bright text-on-surface-variant border-outline-variant hover:text-on-surface'
                        }`}
                      >
                        {m.page ? `${t('scanner.pageLabel').replace('{page}', String(m.page))} · ` : ''}
                        {t('scanner.multiQrItem').replace('{index}', String(idx + 1))}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quiet Result Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const meta = getTypeMeta(parsedData.type);
                    return (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                        {meta.icon}
                        <span>{meta.label}</span>
                      </span>
                    );
                  })()}

                  {parsedData.format && parsedData.format !== 'QR_CODE' && parsedData.type !== 'barcode' && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant">
                      {formatBarcodeLabel(parsedData.format)}
                    </span>
                  )}

                  {parsedData.type === 'url' && parsedData.safety && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-mono text-[11px] ${parsedData.safety.status === 'caution'
                        ? 'bg-red-50 border border-red-300 text-red-800'
                        : parsedData.safety.status === 'warning'
                          ? 'bg-amber-50 border border-amber-300 text-amber-900'
                          : 'text-on-surface-variant border border-outline-variant bg-surface-bright'
                        }`}
                    >
                      <ShieldCheck size={12} className="shrink-0" aria-hidden="true" />
                      <span>
                        {parsedData.safety.badgeLabelKey ? t(parsedData.safety.badgeLabelKey) : parsedData.safety.badgeLabel}
                      </span>
                    </span>
                  )}

                  {parsedData.type === 'wifi' && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant">
                      {parsedData.wifi?.authType || 'WPA'}
                    </span>
                  )}

                  {parsedData.type === 'otpauth' && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant uppercase">
                      {parsedData.otpauth?.method || 'TOTP'}
                    </span>
                  )}

                  {parsedData.type === 'payment' && parsedData.payment?.currency && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant">
                      {parsedData.payment.currency}
                    </span>
                  )}

                  {parsedData.type === 'barcode' && parsedData.barcode?.format && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant">
                      {parsedData.barcode.format}
                    </span>
                  )}

                  {decodeSource && (
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {decodeDurationMs ? `${decodeDurationMs}ms · ` : ''}
                      {decodeSource === 'server'
                        ? t('scanner.serverTelemetry')
                        : decodeSource === 'sample'
                          ? t('scanner.sampleTelemetry')
                          : t('scanner.localTelemetry')}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={resetScanner}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer shrink-0"
                >
                  <RefreshCw size={12} strokeWidth={1.75} aria-hidden="true" />
                  <span>{t('scanner.scanAnother')}</span>
                </button>
              </div>

              {/* Direct Parsed Content (Single Clean Layer) */}
              {parsedData.type === 'url' && (
                <div className="space-y-2.5">
                  <h2 className="text-lg font-semibold text-on-surface break-all">
                    {parsedData.domain || t('scanner.formats.urlsTitle')}
                  </h2>

                  {parsedData.safety && parsedData.safety.status !== 'safe' && (
                    <div
                      className={`p-3 rounded-md flex items-start gap-2.5 text-xs border ${
                        parsedData.safety.status === 'caution'
                          ? 'bg-red-50/80 border-red-300 text-red-900'
                          : 'bg-amber-50/80 border-amber-300 text-amber-900'
                      }`}
                    >
                      <AlertTriangle
                        size={14}
                        className={`shrink-0 mt-0.5 ${
                          parsedData.safety.status === 'caution' ? 'text-red-700' : 'text-amber-700'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{t('scanner.results.securityNotice')}</p>
                        <ul className="list-disc list-inside mt-0.5 space-y-0.5">
                          {(parsedData.safety.reasonKeys.length > 0
                            ? parsedData.safety.reasonKeys.map((k) => t(k))
                            : parsedData.safety.reasons
                          ).map((reason, idx) => (
                            <li key={idx}>{reason}</li>
                          ))}
                        </ul>

                        {parsedData.safety.isShortener && !resolvedUrlInfo && !localOnly && (
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={handleCheckShortenerDestination}
                              disabled={isResolvingUrl}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface text-[11px] font-medium hover:bg-surface-bright disabled:opacity-60 cursor-pointer"
                            >
                              {isResolvingUrl ? (
                                <>
                                  <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                                  <span>{t('scanner.checkingDestination')}</span>
                                </>
                              ) : (
                                <span>{t('scanner.checkDestination')}</span>
                              )}
                            </button>
                            {resolveUrlError && (
                              <p className="mt-1.5 text-[11px] text-red-800">{resolveUrlError}</p>
                            )}
                          </div>
                        )}

                        {resolvedUrlInfo && (
                          <div className="mt-2 pt-2 border-t border-black/10 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold">{t('scanner.resolvedDestination')}</span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface">
                                {resolvedUrlInfo.safety.badgeLabelKey
                                  ? t(resolvedUrlInfo.safety.badgeLabelKey)
                                  : resolvedUrlInfo.safety.badgeLabel}
                              </span>
                            </div>
                            <code className="block font-mono text-[11px] break-all select-all text-on-surface">
                              {resolvedUrlInfo.finalUrl}
                            </code>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {parsedData.gs1 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-semibold">
                        {t('scanner.gs1Badge', 'GS1 Digital Link')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                        {t('scanner.gs1Gtin', 'GTIN')}: {parsedData.gs1.gtin}
                      </span>
                      {parsedData.gs1.lot && (
                        <span className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                          {t('scanner.gs1Lot', 'Lot (10)')}: {parsedData.gs1.lot}
                        </span>
                      )}
                      {parsedData.gs1.serial && (
                        <span className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                          {t('scanner.gs1Serial', 'Serial (21)')}: {parsedData.gs1.serial}
                        </span>
                      )}
                      {parsedData.gs1.expiryDate && (
                        <span className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                          {t('scanner.gs1Expiry', 'Exp (17)')}: {parsedData.gs1.expiryDate}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5">
                    <code id="decoded-url" className="font-mono text-xs text-on-surface break-all select-all">
                      {scanResult}
                    </code>
                  </div>
                </div>
              )}

              {parsedData.type === 'whatsapp' && (
                <div className="space-y-2.5">
                  <h2 className="text-lg font-semibold text-on-surface">
                    {parsedData.whatsapp?.phone || t('scanner.badges.whatsappChat')}
                  </h2>
                  {parsedData.whatsapp?.message && (
                    <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5 text-[13px] text-on-surface break-words">
                      {parsedData.whatsapp.message}
                    </div>
                  )}
                  <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5">
                    <code id="decoded-url" className="font-mono text-xs text-on-surface-variant break-all select-all">
                      {scanResult}
                    </code>
                  </div>
                </div>
              )}

              {parsedData.type === 'wifi' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h2 className="text-lg font-semibold text-on-surface break-all">
                      {parsedData.wifi?.ssid || '—'}
                    </h2>
                    {parsedData.wifi?.hidden && (
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant">
                        {t('scanner.results.wifiHidden')}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5">
                      <p className="font-mono text-[11px] uppercase text-on-surface-variant">
                        {t('scanner.results.securityMode')}
                      </p>
                      <p className="text-sm font-medium text-on-surface mt-0.5">
                        {parsedData.wifi?.authType || 'WPA/WPA2'}
                      </p>
                    </div>

                    <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5">
                      <p className="font-mono text-[11px] uppercase text-on-surface-variant">
                        {t('scanner.results.networkPassword')}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="font-mono text-sm text-on-surface break-all">
                          {parsedData.wifi?.password
                            ? showPassword
                              ? parsedData.wifi.password
                              : '••••••••••••'
                            : t('scanner.results.openNoPassword')}
                        </span>
                        {parsedData.wifi?.password && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              title={showPassword ? t('scanner.results.hidePassword') : t('scanner.results.showPassword')}
                              aria-label={showPassword ? t('scanner.results.hidePassword') : t('scanner.results.showPassword')}
                              className="p-1 rounded-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
                            >
                              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(parsedData.wifi?.password, t('scanner.results.wifiCopied'))}
                              title={t('scanner.connectWifi')}
                              aria-label={t('scanner.connectWifi')}
                              className="p-1 rounded-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
                            >
                              <Copy size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {parsedData.type === 'vcard' && (
                <div className="space-y-2.5">
                  <h2 className="text-lg font-semibold text-on-surface">
                    {parsedData.vcard?.name || t('scanner.results.contactInfo')}
                  </h2>

                  <div className="bg-surface-bright border border-outline-variant rounded-md divide-y divide-outline-variant text-xs">
                    {parsedData.vcard?.phone && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.badges.phoneNumber')}
                        </span>
                        <a href={`tel:${parsedData.vcard.phone}`} className="font-mono text-on-surface hover:underline truncate">
                          {parsedData.vcard.phone}
                        </a>
                      </div>
                    )}
                    {parsedData.vcard?.email && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.badges.emailAddress')}
                        </span>
                        <a href={`mailto:${parsedData.vcard.email}`} className="font-mono text-on-surface hover:underline truncate">
                          {parsedData.vcard.email}
                        </a>
                      </div>
                    )}
                    {parsedData.vcard?.org && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.org')}
                        </span>
                        <span className="text-on-surface truncate">
                          {parsedData.vcard.org}
                          {parsedData.vcard.title ? ` · ${parsedData.vcard.title}` : ''}
                        </span>
                      </div>
                    )}
                    {parsedData.vcard?.url && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.website')}
                        </span>
                        <span className="font-mono text-on-surface truncate">{parsedData.vcard.url}</span>
                      </div>
                    )}
                    {parsedData.vcard?.address && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.address')}
                        </span>
                        <span className="text-on-surface truncate">{parsedData.vcard.address}</span>
                      </div>
                    )}
                    {parsedData.vcard?.notes && (
                      <div className="px-3.5 py-2 flex items-start justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.notes')}
                        </span>
                        <span className="text-on-surface text-right break-words">{parsedData.vcard.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {parsedData.type === 'email' && (
                <div className="space-y-2.5">
                  <h2 className="text-lg font-semibold text-on-surface break-all">
                    {parsedData.email?.to}
                  </h2>
                  {(parsedData.email?.subject || parsedData.email?.body) && (
                    <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5 space-y-1 text-xs">
                      {parsedData.email.subject && (
                        <p className="text-on-surface font-medium">{parsedData.email.subject}</p>
                      )}
                      {parsedData.email.body && (
                        <p className="text-on-surface-variant break-words">{parsedData.email.body}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {parsedData.type === 'phone' && (
                <h2 className="text-lg font-mono font-semibold text-on-surface">
                  {parsedData.phone?.number}
                </h2>
              )}

              {parsedData.type === 'sms' && (
                <div className="space-y-2">
                  <h2 className="text-lg font-mono font-semibold text-on-surface">
                    {parsedData.sms?.number}
                  </h2>
                  {parsedData.sms?.message && (
                    <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5 text-xs text-on-surface break-words">
                      {parsedData.sms.message}
                    </div>
                  )}
                </div>
              )}

              {parsedData.type === 'geo' && (
                <h2 className="text-lg font-mono font-semibold text-on-surface">
                  {parsedData.geo?.lat && parsedData.geo?.lng
                    ? `${parsedData.geo.lat}, ${parsedData.geo.lng}`
                    : parsedData.title || t('scanner.formats.mapsTitle')}
                </h2>
              )}

              {parsedData.type === 'event' && (
                <div className="space-y-2.5">
                  <h2 className="text-lg font-semibold text-on-surface">
                    {parsedData.event?.summary}
                  </h2>
                  {(parsedData.event?.location || parsedData.event?.dtstart || parsedData.event?.description) && (
                    <div className="bg-surface-bright border border-outline-variant rounded-md divide-y divide-outline-variant text-xs">
                      {parsedData.event.dtstart && (
                        <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] uppercase text-on-surface-variant">{t('scanner.results.start')}</span>
                          <span className="font-mono text-on-surface">{formatICSDate(parsedData.event.dtstart, locale)}</span>
                        </div>
                      )}
                      {parsedData.event.dtend && (
                        <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] uppercase text-on-surface-variant">{t('scanner.results.end')}</span>
                          <span className="font-mono text-on-surface">{formatICSDate(parsedData.event.dtend, locale)}</span>
                        </div>
                      )}
                      {parsedData.event.location && (
                        <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] uppercase text-on-surface-variant">{t('scanner.results.location')}</span>
                          <span className="text-on-surface truncate">{parsedData.event.location}</span>
                        </div>
                      )}
                      {parsedData.event.description && (
                        <div className="px-3.5 py-2 flex items-start justify-between gap-3">
                          <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">{t('scanner.results.description')}</span>
                          <span className="text-on-surface text-right break-words">{parsedData.event.description}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {parsedData.type === 'otpauth' && parsedData.otpauth && (
                <div className="space-y-2.5">
                  <h2 className="text-lg font-semibold text-on-surface break-all">
                    {parsedData.otpauth.issuer || parsedData.otpauth.account || t('scanner.badges.otpAuth')}
                  </h2>

                  <div className="bg-surface-bright border border-outline-variant rounded-md divide-y divide-outline-variant text-xs">
                    {parsedData.otpauth.issuer && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.otpIssuer')}
                        </span>
                        <span className="text-on-surface truncate">{parsedData.otpauth.issuer}</span>
                      </div>
                    )}
                    {parsedData.otpauth.account && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.otpAccount')}
                        </span>
                        <span className="font-mono text-on-surface truncate">{parsedData.otpauth.account}</span>
                      </div>
                    )}
                    {parsedData.otpauth.secret && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.otpSecret')}
                        </span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-on-surface truncate">
                            {showOtpSecret ? parsedData.otpauth.secret : '••••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowOtpSecret((prev) => !prev)}
                            title={showOtpSecret ? t('scanner.results.hideSecret') : t('scanner.results.revealSecret')}
                            aria-label={showOtpSecret ? t('scanner.results.hideSecret') : t('scanner.results.revealSecret')}
                            className="p-1 rounded-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
                          >
                            {showOtpSecret ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(parsedData.otpauth?.secret, t('studio.buttons.copied'))}
                            title={t('scanner.copyContent')}
                            aria-label={t('scanner.copyContent')}
                            className="p-1 rounded-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
                          >
                            <Copy size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-on-surface-variant">
                    {t('scanner.results.otpSecurityNote')}
                  </p>
                </div>
              )}

              {parsedData.type === 'payment' && parsedData.payment && (
                <div className="space-y-2.5">
                  <h2 className="text-lg font-semibold text-on-surface break-all">
                    {parsedData.payment.name || parsedData.payment.recipient}
                  </h2>

                  <div className="bg-surface-bright border border-outline-variant rounded-md divide-y divide-outline-variant text-xs">
                    <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                        {t('scanner.results.paymentRecipient')}
                      </span>
                      <span className="font-mono text-on-surface truncate">{parsedData.payment.recipient}</span>
                    </div>
                    {parsedData.payment.amount && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.paymentAmount')}
                        </span>
                        <span className="font-mono font-medium text-on-surface">
                          {parsedData.payment.amount}{parsedData.payment.currency ? ` ${parsedData.payment.currency}` : ''}
                        </span>
                      </div>
                    )}
                    {parsedData.payment.note && (
                      <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase text-on-surface-variant shrink-0">
                          {t('scanner.results.paymentNote')}
                        </span>
                        <span className="text-on-surface truncate">{parsedData.payment.note}</span>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-amber-900 bg-amber-50/80 border border-amber-300 rounded-md px-3 py-2">
                    {t('scanner.results.paymentVerifyNotice')}
                  </p>
                </div>
              )}

              {parsedData.type === 'barcode' && (
                <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-2.5">
                  <code id="decoded-url" className="text-base font-mono font-semibold text-on-surface select-all">
                    {parsedData.barcode?.code || scanResult}
                  </code>
                </div>
              )}

              {parsedData.type === 'text' && (
                <div className="space-y-2">
                  {parsedData.isJson && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant">
                        JSON
                      </span>
                      <div className="inline-flex items-center p-0.5 bg-surface-bright border border-outline-variant rounded-sm">
                        <button
                          type="button"
                          onClick={() => setShowRawJson(false)}
                          className={`px-2 py-0.5 rounded-sm text-[11px] font-medium cursor-pointer ${
                            !showRawJson ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {t('scanner.jsonPretty')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRawJson(true)}
                          className={`px-2 py-0.5 rounded-sm text-[11px] font-medium cursor-pointer ${
                            showRawJson ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {t('scanner.jsonRaw')}
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="bg-surface-bright border border-outline-variant rounded-md px-3.5 py-3">
                    <pre id="decoded-url" className="font-mono text-xs text-on-surface whitespace-pre-wrap break-all max-h-56 overflow-y-auto select-all">
                      {parsedData.isJson && !showRawJson ? parsedData.formattedJson : scanResult}
                    </pre>
                  </div>
                </div>
              )}

              {/* Compact Single-Row Action Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {parsedData.type === 'whatsapp' && (
                  <a
                    href={parsedData.whatsapp?.chatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <MessageSquare size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.results.chatWhatsApp')}</span>
                  </a>
                )}

                {parsedData.type === 'url' && (
                  <a
                    href={parsedData.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.openLink')}</span>
                  </a>
                )}

                {parsedData.type === 'wifi' && parsedData.wifi?.password && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(parsedData.wifi?.password, t('scanner.results.wifiCopied'))}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.connectWifi')}</span>
                  </button>
                )}

                {parsedData.type === 'vcard' && (
                  <button
                    type="button"
                    onClick={downloadVCardFile}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <User size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.saveVCard')}</span>
                  </button>
                )}

                {parsedData.type === 'event' && (
                  <button
                    type="button"
                    onClick={downloadIcsFile}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <Calendar size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.downloads.addCalendar')}</span>
                  </button>
                )}

                {parsedData.type === 'email' && (
                  <a
                    href={`mailto:${parsedData.email?.to}${parsedData.email?.subject ? `?subject=${encodeURIComponent(parsedData.email.subject)}` : ''}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <Mail size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.sendEmail')}</span>
                  </a>
                )}

                {parsedData.type === 'phone' && (
                  <a
                    href={`tel:${parsedData.phone?.number}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <Phone size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.callPhone')}</span>
                  </a>
                )}

                {parsedData.type === 'geo' && (
                  <a
                    href={parsedData.geo?.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.openMap')}</span>
                  </a>
                )}

                {parsedData.type === 'payment' && safePaymentHref && (
                  <a
                    href={safePaymentHref}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <CreditCard size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.openPaymentApp')}</span>
                  </a>
                )}

                {parsedData.type === 'barcode' && parsedData.barcode?.searchUrl && (
                  <a
                    href={parsedData.barcode.searchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.searchProduct')}</span>
                  </a>
                )}

                <button
                  id="copy-btn"
                  type="button"
                  onClick={() => copyToClipboard(scanResult, undefined, true)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${hasDedicatedPrimaryAction
                    ? 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-bright hover:border-zinc-400'
                    : 'bg-primary text-on-primary border-primary hover:opacity-90'
                    }`}
                >
                  {copiedInline ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <Copy size={14} strokeWidth={1.75} aria-hidden="true" />}
                  <span>{copiedInline ? t('scanner.copied') : t('scanner.copyContent')}</span>
                </button>

                {canNativeShare && (
                  <button
                    id="share-btn"
                    type="button"
                    onClick={handleShareResult}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md border border-outline-variant text-[13px] font-medium hover:bg-surface-bright hover:border-zinc-400 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <Share2 size={14} strokeWidth={1.75} className="text-on-surface-variant" aria-hidden="true" />
                    <span>{t('scanner.share')}</span>
                  </button>
                )}
              </div>
            </div>
  );
}
