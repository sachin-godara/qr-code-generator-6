import React from 'react';
import {
  Loader2,
  Crop,
  RefreshCw,
  UploadCloud,
  Clipboard,
  FileText,
  Camera,
  ScanLine,
} from 'lucide-react';
import RegionCropOverlay from './RegionCropOverlay';
import { isPdfDocumentFile, type QRScannerEngine } from './useQRScannerEngine';

export function ScannerUploadZone({ engine }: { engine: QRScannerEngine }) {
  const {
    t,
    activeTab,
    fileInputRef,
    handleFileUpload,
    dropZoneRef,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    isDragging,
    isProcessingImage,
    deepScanStep,
    isDeepScanning,
    failedFile,
    localOnly,
    handleTabChange,
    error,
    uploadedImagePreview,
    previewMeta,
    scanResult,
    decodeSource,
    isCropping,
    setIsCropping,
    processImageFile,
    resetScanner,
    handlePasteClipboard,
  } = engine;

  const sampleSvgSrc = previewMeta?.sampleSvg
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(previewMeta.sampleSvg)}`
    : null;
  const activePreviewSrc =
    uploadedImagePreview && uploadedImagePreview !== 'pdf-preview'
      ? uploadedImagePreview
      : sampleSvgSrc;
  const isPdfPreview = uploadedImagePreview === 'pdf-preview';
  const hasActiveResultPreview = Boolean(
    scanResult && !isProcessingImage && !isDeepScanning && !error && (uploadedImagePreview || sampleSvgSrc)
  );
  const isDecoding = Boolean(
    (uploadedImagePreview || previewMeta) && (isProcessingImage || isDeepScanning)
  );
  const isFailedState = Boolean(
    uploadedImagePreview && !isProcessingImage && !isDeepScanning && error
  );

  return (
    <div
      role="tabpanel"
      id="panel-upload"
      aria-labelledby="tab-upload"
      hidden={activeTab !== 'file'}
      className={activeTab === 'file' ? 'flex flex-1 flex-col' : 'hidden'}
    >
      <input
        type="file"
        accept="image/*,.svg,application/pdf,.pdf"
        multiple
        ref={fileInputRef}
        className="sr-only"
        onChange={handleFileUpload}
        disabled={isProcessingImage || isDeepScanning}
      />

      {/* State 1: Active Image or PDF Decoding */}
      {isDecoding && (
        <div className="scanner-dot-grid min-h-[340px] flex-1 bg-surface-bright border border-outline-variant rounded-lg px-6 py-10 flex flex-col items-center justify-center text-center">
          <div className="w-24 h-24 rounded-md bg-surface-container-lowest border border-outline-variant p-2 mb-4 relative overflow-hidden flex items-center justify-center">
            {isPdfPreview || !activePreviewSrc ? (
              <FileText size={28} strokeWidth={1.5} className="text-on-surface-variant" aria-hidden="true" />
            ) : (
              <img
                src={activePreviewSrc}
                alt={t('scanner.aria.uploadedPreview')}
                width={96}
                height={96}
                className="w-full h-full object-contain opacity-65"
              />
            )}
            <div
              className="absolute inset-x-1 h-px bg-primary"
              style={{ animation: 'qr-reticle-sweep 1.8s ease-in-out infinite' }}
            />
          </div>
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-on-surface mb-1">
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            <span>{isDeepScanning ? t('scanner.aiDeepScan') : t('scanner.scanning')}</span>
          </div>
          <p className="text-[13px] text-on-surface-variant max-w-sm">
            {isDeepScanning ? deepScanStep : t('scanner.decodingLocal')}
          </p>
        </div>
      )}

      {/* State 2: Unreadable Image / PDF Prompt + Inline Region Cropper */}
      {isFailedState && (
        <div className="min-h-[340px] flex-1 bg-surface-bright border border-outline-variant rounded-lg px-6 py-8 flex flex-col items-center justify-center text-center">
          {isCropping && !isPdfPreview && uploadedImagePreview ? (
            <RegionCropOverlay
              imageUrl={uploadedImagePreview}
              onConfirmCrop={({ rect, rotateDeg, invert }) => {
                if (failedFile) {
                  processImageFile(failedFile, { cropRect: rect, rotateDeg, invert });
                }
              }}
              onCancel={() => setIsCropping(false)}
            />
          ) : (
            <>
              <div className="w-20 h-20 rounded-md bg-surface-container-lowest border border-outline-variant p-1.5 mb-4 flex items-center justify-center">
                {isPdfPreview || !uploadedImagePreview ? (
                  <FileText size={26} strokeWidth={1.5} className="text-on-surface-variant" aria-hidden="true" />
                ) : (
                  <img
                    src={uploadedImagePreview}
                    alt={t('scanner.aria.uploadedAttempt')}
                    width={80}
                    height={80}
                    className="w-full h-full object-contain opacity-75"
                  />
                )}
              </div>

              <p className="text-sm font-semibold text-on-surface mb-1">
                {t('scanner.couldNotRead')}
              </p>
              <p className="text-[13px] text-on-surface-variant max-w-sm leading-relaxed mb-5">
                {error && error.startsWith('scanner.') ? t(error) : error || t('scanner.couldNotReadDesc')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {failedFile && isPdfDocumentFile(failedFile) && localOnly ? (
                  <button
                    type="button"
                    onClick={() => processImageFile(failedFile, { allowServerFallback: true })}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <FileText size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.scanPdfServer')}</span>
                  </button>
                ) : (
                  <>
                    {failedFile && !isPdfDocumentFile(failedFile) && (
                      <button
                        type="button"
                        onClick={() => setIsCropping(true)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                      >
                        <Crop size={15} strokeWidth={1.75} aria-hidden="true" />
                        <span>{t('scanner.cropQrRegion')}</span>
                      </button>
                    )}

                    {localOnly && failedFile && !isPdfDocumentFile(failedFile) && (
                      <button
                        type="button"
                        onClick={() => processImageFile(failedFile, { allowServerFallback: true })}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md border border-outline-variant text-[13px] font-medium hover:bg-surface-container cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                      >
                        <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>{t('scanner.tryServerScan')}</span>
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border text-[13px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 ${
                    failedFile
                      ? 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container'
                      : 'bg-primary text-on-primary border-primary hover:opacity-90'
                  }`}
                >
                  <UploadCloud size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>{t('scanner.tryAnotherImage')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('camera')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md border border-outline-variant text-[13px] font-medium hover:bg-surface-container cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                >
                  <Camera size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>{t('scanner.scanWithCamera')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={resetScanner}
                className="mt-4 text-xs font-medium text-on-surface-variant hover:text-on-surface hover:underline cursor-pointer"
              >
                {t('scanner.clearAndReturn')}
              </button>
            </>
          )}
        </div>
      )}

      {/* State 3: Active Framed Preview (Side-by-Side on Desktop) */}
      {hasActiveResultPreview && (
        <div
          ref={dropZoneRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`scanner-dot-grid relative min-h-[340px] flex-1 rounded-lg border p-6 flex flex-col items-center justify-center text-center transition-colors duration-150 ${
            isDragging
              ? 'bg-[#eff6ff] border-[#2563eb]'
              : 'bg-surface-bright border-outline-variant'
          }`}
        >
          {/* 4 Corner Reticles */}
          <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t-2 border-l-2 border-zinc-300" />
          <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t-2 border-r-2 border-zinc-300" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b-2 border-l-2 border-zinc-300" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b-2 border-r-2 border-zinc-300" />

          {/* Top-Right Replace / Clear Controls */}
          <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-[12px] font-medium text-on-surface-variant transition hover:border-zinc-400 hover:text-on-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
            >
              {t('scanner.replaceFile')}
            </button>
            <button
              type="button"
              onClick={resetScanner}
              className="rounded-md border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-[12px] font-medium text-on-surface-variant transition hover:border-zinc-400 hover:text-on-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
            >
              {t('scanner.clearFile')}
            </button>
          </div>

          {/* Framed Artwork Card */}
          <div className="mt-4 flex items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-5">
            {isPdfPreview || !activePreviewSrc ? (
              <div className="flex h-36 w-36 flex-col items-center justify-center gap-2 text-on-surface-variant">
                <FileText size={36} strokeWidth={1.5} aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase">PDF</span>
              </div>
            ) : (
              <img
                src={activePreviewSrc}
                alt={t('scanner.aria.uploadedPreview')}
                width={previewMeta?.isBarcode ? 240 : 192}
                height={previewMeta?.isBarcode ? 120 : 192}
                className={
                  previewMeta?.isBarcode
                    ? 'h-28 w-56 sm:h-32 sm:w-64 object-contain'
                    : 'h-40 w-40 sm:h-48 sm:w-48 object-contain'
                }
              />
            )}
          </div>

          {/* Bottom File & Decode Telemetry */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-mono text-[11.5px] text-on-surface-variant">
            <span className="text-on-surface font-medium max-w-[220px] truncate">
              {previewMeta?.filename || 'qr-image'}
            </span>
            {previewMeta?.dimensions && (
              <>
                <span aria-hidden="true">·</span>
                <span>{previewMeta.dimensions}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-on-surface">
              {decodeSource === 'server' ? t('scanner.decodedServerTag') : t('scanner.decodedLocallyTag')}
            </span>
          </div>
        </div>
      )}

      {/* State 4: Clean Empty Dropzone */}
      {!isDecoding && !isFailedState && !hasActiveResultPreview && (
        <div
          ref={dropZoneRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`scanner-dot-grid group relative min-h-[340px] flex-1 rounded-lg px-6 py-9 sm:py-11 flex flex-col items-center justify-center text-center border border-dashed transition-colors duration-150 ease-out select-none ${
            isDragging
              ? 'bg-[#eff6ff] border-[#2563eb]'
              : 'bg-surface-container-low/70 border-outline-variant hover:border-zinc-400'
          }`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t-2 border-l-2 transition-colors duration-150 ${
              isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
            }`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t-2 border-r-2 transition-colors duration-150 ${
              isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
            }`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b-2 border-l-2 transition-colors duration-150 ${
              isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
            }`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b-2 border-r-2 transition-colors duration-150 ${
              isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
            }`}
          />

          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface mb-4">
            <ScanLine size={20} strokeWidth={1.75} aria-hidden="true" />
          </div>

          <h2 className="text-[15px] sm:text-base font-semibold text-on-surface mb-1">
            {t('scanner.dropImage')}
          </h2>
          <p className="text-[13px] text-on-surface-variant mb-5 max-w-md">
            {t('scanner.dropSubtitle')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-5">
            <button
              id="browse-btn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
            >
              <UploadCloud size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{t('scanner.browseFiles')}</span>
            </button>

            <button
              id="paste-btn"
              type="button"
              onClick={handlePasteClipboard}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md border border-outline-variant text-[13px] font-medium hover:bg-surface-bright hover:border-zinc-400 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
            >
              <Clipboard size={14} strokeWidth={1.75} className="text-on-surface-variant" aria-hidden="true" />
              <span>{t('scanner.pasteButton')}</span>
            </button>
          </div>

          <p className="font-mono text-[11px] text-on-surface-variant">
            {t('scanner.formatSpecLine')}
          </p>
        </div>
      )}
    </div>
  );
}
