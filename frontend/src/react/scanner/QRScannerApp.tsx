import React from 'react';
import {
  AlertCircle,
  Check,
  History,
  Image as ImageIcon,
  Camera,
  Lock,
  X,
  ArrowRight,
  ArrowLeft,
  Crosshair,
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
    inspectorTab,
    setInspectorTab,
    scanHistory,
    toastMessage,
    error,
    setError,
    uploadedImagePreview,
    scanResult,
    parsedData,
    isScanning,
    cameraBatchMode,
    loadSampleQR,
    downloadCleanQRImage,
    downloadSvgQR,
    isGeneratingDownloadQR,
    getStudioUrl,
  } = engine;

  const isMobileBatchCameraActive = activeTab === 'camera' && isScanning && cameraBatchMode;
  const hideLeftOnMobile =
    inspectorTab === 'history' || (Boolean(scanResult) && !isMobileBatchCameraActive);
  const showRightOnMobile = inspectorTab === 'history' || Boolean(scanResult);
  const rightPaneRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
    if (!showRightOnMobile || isMobileBatchCameraActive) return;
    const el = rightPaneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 70 || rect.top > window.innerHeight * 0.75) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [scanResult, inspectorTab, showRightOnMobile, isMobileBatchCameraActive]);

  return (
    <div className="w-full max-w-[1200px] mx-auto relative">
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

      {/* Monochrome Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 lg:absolute lg:bottom-auto lg:top-3 z-50 flex items-center gap-2 bg-primary text-on-primary border border-zinc-700 px-3.5 py-1.5 rounded-md text-xs font-medium max-w-[90%] shadow-md"
        >
          <Check size={13} className="shrink-0" strokeWidth={2.25} />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* 12-Column Studio Split on Desktop, Single-Pane In-Place Swap on Mobile (< lg) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* ================================================================
            LEFT PANE (7 cols): Input & Viewfinder Panel
           ================================================================ */}
        <div
          className={`flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest lg:col-span-7 ${
            hideLeftOnMobile ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Left Panel Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant px-4 sm:px-5 py-3 bg-surface-container-lowest">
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
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-sm text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                  activeTab === 'file'
                    ? 'bg-surface-container-lowest text-on-surface border border-outline-variant shadow-[0_1px_2px_rgba(24,24,27,0.06)]'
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
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-sm text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                  activeTab === 'camera'
                    ? 'bg-surface-container-lowest text-on-surface border border-outline-variant shadow-[0_1px_2px_rgba(24,24,27,0.06)]'
                    : 'bg-transparent text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                <Camera size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>{t('scanner.cameraTab')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Quiet Ctrl+V Hint Badge (Desktop / Tablet) */}
              <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] text-on-surface-variant mr-1">
                <kbd className="rounded border border-outline-variant bg-surface-bright px-1.5 py-0.5 text-[10.5px] font-medium text-on-surface">
                  {t('scanner.pasteKeyLabel')}
                </kbd>
                <span>+</span>
                <kbd className="rounded border border-outline-variant bg-surface-bright px-1.5 py-0.5 text-[10.5px] font-medium text-on-surface">
                  V
                </kbd>
                <span className="ml-0.5">{t('scanner.pasteToPaste')}</span>
              </span>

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

              {/* Mobile-only History shortcut when right pane is hidden (< lg) */}
              <button
                type="button"
                onClick={() => setInspectorTab('history')}
                className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest text-xs font-medium text-on-surface hover:bg-surface-bright transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
              >
                <History size={13} strokeWidth={1.75} className="text-on-surface-variant" aria-hidden="true" />
                <span>{t('scanner.historyTab')}</span>
                {scanHistory.length > 0 && (
                  <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded-sm bg-surface-container text-on-surface tabular-nums">
                    {scanHistory.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Left Pane Body */}
          <div className="flex flex-1 flex-col p-4 sm:p-5">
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
                  aria-label={t('scanner.dismissNotice')}
                  className="p-0.5 text-red-700 hover:text-red-900 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <ScannerUploadZone engine={engine} />
            <ScannerCameraView engine={engine} />
          </div>

          {/* Left Pane Footer: Sample Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-outline-variant bg-surface-bright px-4 sm:px-5 py-3">
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
              {t('scanner.samplePrompt')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['url', 'whatsapp', 'wifi', 'vcard', 'ean13'] as const).map((sampleKey) => {
                const labelKey =
                  sampleKey === 'url'
                    ? 'scanner.sampleWebsite'
                    : sampleKey === 'whatsapp'
                      ? 'scanner.sampleWhatsApp'
                      : sampleKey === 'wifi'
                        ? 'scanner.sampleWifi'
                        : sampleKey === 'vcard'
                          ? 'scanner.sampleVCard'
                          : 'scanner.sampleEan13';
                return (
                  <button
                    key={sampleKey}
                    type="button"
                    onClick={() => loadSampleQR(sampleKey)}
                    className="px-2.5 py-1 bg-surface-container-lowest border border-outline-variant rounded-sm font-mono text-[11.5px] font-medium text-on-surface hover:border-zinc-400 hover:bg-surface-container-low transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                  >
                    {t(labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================================================================
            RIGHT PANE (5 cols): Decoded Output & History Inspector
           ================================================================ */}
        <div
          ref={rightPaneRef}
          className={`scroll-mt-20 flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest lg:col-span-5 ${
            showRightOnMobile ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Inspector Header: Underline Tabs */}
          <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-5 bg-surface-container-lowest">
            <div role="tablist" aria-label={t('scanner.decodedResult')} className="flex items-center gap-6">
              <button
                role="tab"
                id="tab-result"
                aria-selected={inspectorTab === 'result'}
                aria-controls="panel-result"
                type="button"
                onClick={() => setInspectorTab('result')}
                className={`border-b-2 py-3.5 text-[13px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                  inspectorTab === 'result'
                    ? 'border-primary text-on-surface'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t('scanner.resultTab')}
              </button>

              <button
                role="tab"
                id="tab-history"
                aria-selected={inspectorTab === 'history'}
                aria-controls="panel-history"
                type="button"
                onClick={() => setInspectorTab('history')}
                className={`inline-flex items-center gap-1.5 border-b-2 py-3.5 text-[13px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                  inspectorTab === 'history'
                    ? 'border-primary text-on-surface'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span>{t('scanner.historyTab')}</span>
                <span
                  className={`rounded-sm border px-1.5 py-0.5 font-mono text-[10.5px] font-medium tabular-nums ${
                    inspectorTab === 'history'
                      ? 'border-outline-variant bg-surface-container text-on-surface'
                      : 'border-outline-variant bg-surface-bright text-on-surface-variant'
                  }`}
                >
                  {scanHistory.length}
                </span>
              </button>
            </div>

            {/* Mobile-only Back to Scanner button when viewing History without an active scan */}
            {inspectorTab === 'history' && !scanResult && (
              <button
                type="button"
                onClick={() => setInspectorTab('result')}
                className="lg:hidden inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer py-1.5"
              >
                <ArrowLeft size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>{t('scanner.backToScanner')}</span>
              </button>
            )}
          </div>

          {/* TAB 1: DECODED RESULT */}
          <div
            role="tabpanel"
            id="panel-result"
            aria-labelledby="tab-result"
            hidden={inspectorTab !== 'result'}
            className={inspectorTab === 'result' ? 'flex flex-1 flex-col justify-between' : 'hidden'}
          >
            {!scanResult || !parsedData ? (
              <div className="flex flex-1 flex-col items-center justify-center p-7 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-outline-variant bg-surface-bright text-on-surface-variant">
                  <Crosshair size={20} strokeWidth={1.5} aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-[16px] font-semibold tracking-tight text-on-surface">
                  {t('scanner.readyTitle')}
                </h2>
                <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-on-surface-variant">
                  {t('scanner.readyDesc')}
                </p>

                <ul className="mt-6 w-full max-w-[270px] space-y-2 border-t border-outline-variant pt-5 text-left text-[12px] text-on-surface-variant">
                  <li className="flex items-center gap-2">
                    <Check size={14} strokeWidth={2} className="shrink-0 text-on-surface" aria-hidden="true" />
                    <span>{t('scanner.readyBullet1')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} strokeWidth={2} className="shrink-0 text-on-surface" aria-hidden="true" />
                    <span>{t('scanner.readyBullet2')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} strokeWidth={2} className="shrink-0 text-on-surface" aria-hidden="true" />
                    <span>{t('scanner.readyBullet3')}</span>
                  </li>
                </ul>
              </div>
            ) : (
              <>
                <div className="p-4 sm:p-5 flex-1">
                  <ScannerResultCard engine={engine} />
                </div>

                {/* Bottom Utility Footer: Save QR + Open in Studio */}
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
              </>
            )}
          </div>

          {/* TAB 2: HISTORY */}
          <ScannerHistoryDrawer engine={engine} />
        </div>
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
