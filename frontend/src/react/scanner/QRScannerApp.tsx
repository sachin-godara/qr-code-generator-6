import React from 'react';
import {
  AlertCircle,
  Check,
  History,
  Image as ImageIcon,
  Camera,
  Lock,
  X,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import { TranslationProvider } from '../../i18n/useTranslation';
import type { ClientDictionary } from '../../i18n/clientSlices';
import { useQRScannerEngine } from './useQRScannerEngine';
import { ScannerHistoryDrawer } from './ScannerHistoryDrawer';
import { ScannerUploadZone } from './ScannerUploadZone';
import { ScannerCameraView } from './ScannerCameraView';
import { ScannerResultCard } from './ScannerResultCard';

// Re-export pure parser/safety helpers for test and external callers
export {
  type ParsedQRType,
  type URLSafetyReport,
  evaluateURLSafety,
  type ParsedQRData,
  type ScanHistoryItem,
  parseQRContent,
  getCreatorUrl,
  svgFileToPngFile,
  captureVideoFrame,
  detectBarcodeNative,
} from './scannerUtils';

function QRScannerAppContent() {
  const engine = useQRScannerEngine();
  const {
    t,
    activeTab,
    handleTabChange,
    handleTabKeyDown,
    uploadTabRef,
    cameraTabRef,
    localOnly,
    toggleLocalOnly,
    showHistory,
    setShowHistory,
    scanHistory,
    toastMessage,
    error,
    setError,
    uploadedImagePreview,
    scanResult,
    loadSampleQR,
    downloadCleanQRImage,
    downloadSvgQR,
    isGeneratingDownloadQR,
    getStudioUrl,
  } = engine;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <style>{`
        @keyframes qr-reticle-sweep {
          0%, 100% { top: 8%; opacity: 0.45; }
          50% { top: 90%; opacity: 0.9; }
        }
        #qr-reader video {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          display: block;
        }
        #qr-reader #qr-shaded-region {
          display: none !important;
        }
      `}</style>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden relative">
        {/* Monochrome Toast Notification */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="absolute top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-primary text-on-primary border border-zinc-700 px-3.5 py-1.5 rounded-md text-xs font-medium max-w-[90%]"
          >
            <Check size={13} className="shrink-0" strokeWidth={2.25} />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}

        {/* Top Utility Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2 bg-surface-container-lowest">
          <div
            role="tablist"
            aria-label={t('scanner.pageTitle')}
            className="inline-flex items-center p-1 bg-surface-container rounded-md gap-1"
          >
            <button
              ref={uploadTabRef}
              role="tab"
              id="tab-upload"
              aria-selected={activeTab === 'file'}
              aria-controls="panel-upload"
              tabIndex={activeTab === 'file' ? 0 : -1}
              type="button"
              onClick={() => handleTabChange('file')}
              onKeyDown={(e) => handleTabKeyDown(e, 'file')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-sm text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${activeTab === 'file'
                ? 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                : 'bg-transparent text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
            >
              <ImageIcon size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{t('scanner.uploadTab')}</span>
            </button>

            <button
              ref={cameraTabRef}
              role="tab"
              id="tab-camera"
              aria-selected={activeTab === 'camera'}
              aria-controls="panel-camera"
              tabIndex={activeTab === 'camera' ? 0 : -1}
              type="button"
              onClick={() => handleTabChange('camera')}
              onKeyDown={(e) => handleTabKeyDown(e, 'camera')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-sm text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${activeTab === 'camera'
                ? 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                : 'bg-transparent text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
            >
              <Camera size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{t('scanner.cameraTab')}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="local-only-toggle"
              type="button"
              role="switch"
              aria-checked={localOnly}
              onClick={toggleLocalOnly}
              title={t('scanner.localOnlyHint')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                localOnly
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-bright'
              }`}
            >
              <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
              <span>{t('scanner.localOnlyLabel')}</span>
            </button>

            <button
              id="history-toggle"
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              aria-expanded={showHistory}
              aria-controls="scan-history-drawer"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                showHistory
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-bright'
              }`}
            >
              <History size={14} strokeWidth={1.75} className={showHistory ? 'text-on-primary' : 'text-on-surface-variant'} aria-hidden="true" />
              <span>{t('scanner.historyTab')}</span>
              {scanHistory.length > 0 && (
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums ${
                    showHistory ? 'bg-white/15 text-white' : 'bg-surface-container text-on-surface'
                  }`}
                >
                  {scanHistory.length}
                </span>
              )}
              <ChevronDown
                size={14}
                strokeWidth={1.75}
                className={`transition-transform duration-150 ${showHistory ? 'rotate-180 text-on-primary' : 'text-on-surface-variant'}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Inline History Drawer */}
        <ScannerHistoryDrawer engine={engine} />

        {/* Primary Body Area */}
        <div className="p-4 sm:p-6">
          {/* Non-image File Validation Error */}
          {error && !uploadedImagePreview && activeTab !== 'camera' && (
            <div
              role="alert"
              className="mb-4 px-4 py-3 bg-red-50/70 border border-red-300 rounded-md flex items-start justify-between gap-3 text-xs text-red-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{t('scanner.scanNotice')}</p>
                  <p className="mt-0.5 text-red-800">{error.startsWith('scanner.') ? t(error) : error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss"
                className="p-0.5 text-red-700 hover:text-red-900 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* MODE VIEWPORT (UPLOAD OR CAMERA) */}
          {!scanResult && (
            <>
              <ScannerUploadZone engine={engine} />
              <ScannerCameraView engine={engine} />
            </>
          )}

          {/* CLEAN DECODED RESULT PANEL */}
          <ScannerResultCard engine={engine} />
        </div>

        {/* Quiet Bottom Bar */}
        {!scanResult ? (
          <div className="px-4 sm:px-5 py-3 border-t border-outline-variant bg-surface-container-lowest flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-on-surface-variant">
              {t('scanner.samplePrompt')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['url', 'whatsapp', 'wifi', 'vcard'] as const).map((sampleKey) => {
                const labelKey =
                  sampleKey === 'url'
                    ? 'scanner.sampleWebsite'
                    : sampleKey === 'whatsapp'
                      ? 'scanner.sampleWhatsApp'
                      : sampleKey === 'wifi'
                        ? 'scanner.sampleWifi'
                        : 'scanner.sampleVCard';
                return (
                  <button
                    key={sampleKey}
                    type="button"
                    onClick={() => loadSampleQR(sampleKey)}
                    className="px-2.5 py-1 bg-surface-bright border border-outline-variant rounded-sm text-xs font-medium text-on-surface-variant hover:text-on-surface hover:border-zinc-400 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                  >
                    {t(labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="px-4 sm:px-5 py-3 border-t border-outline-variant bg-surface-bright flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="text-on-surface-variant">{t('scanner.saveQrLabel')}</span>
              <button
                type="button"
                onClick={downloadCleanQRImage}
                disabled={isGeneratingDownloadQR}
                className="font-mono text-xs font-medium text-on-surface hover:underline cursor-pointer disabled:opacity-50"
              >
                PNG
              </button>
              <span className="text-outline">·</span>
              <button
                type="button"
                onClick={downloadSvgQR}
                className="font-mono text-xs font-medium text-on-surface hover:underline cursor-pointer"
              >
                SVG
              </button>
            </div>

            <a
              href={getStudioUrl()}
              className="inline-flex items-center gap-1 text-xs font-medium text-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] rounded-sm"
            >
              <span>{t('scanner.openInStudio')}</span>
              <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QRScannerApp({
  locale = 'en',
  initialDict,
}: {
  locale?: string;
  initialDict?: ClientDictionary;
}) {
  return (
    <TranslationProvider locale={locale} initialDict={initialDict}>
      <QRScannerAppContent />
    </TranslationProvider>
  );
}
