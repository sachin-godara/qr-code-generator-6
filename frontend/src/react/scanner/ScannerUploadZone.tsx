import React from 'react';
import {
  Loader2,
  AlertCircle,
  Crop,
  RefreshCw,
  UploadCloud,
  Image as ImageIcon,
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
    isCropping,
    setIsCropping,
    processImageFile,
    resetScanner,
    handlePasteClipboard,
  } = engine;

  return (
              <div
                role="tabpanel"
                id="panel-upload"
                aria-labelledby="tab-upload"
                hidden={activeTab !== 'file'}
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
                {uploadedImagePreview && (isProcessingImage || isDeepScanning) && (
                  <div className="bg-surface-bright border border-outline-variant rounded-lg px-6 py-10 flex flex-col items-center justify-center text-center">
                    <div className="w-24 h-24 rounded-md bg-surface-container-lowest border border-outline-variant p-2 mb-4 relative overflow-hidden flex items-center justify-center">
                      {uploadedImagePreview === 'pdf-preview' ? (
                        <FileText size={28} strokeWidth={1.5} className="text-on-surface-variant" aria-hidden="true" />
                      ) : (
                        <img
                          src={uploadedImagePreview}
                          alt={t('scanner.aria.uploadedPreview')}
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
                {uploadedImagePreview && !isProcessingImage && !isDeepScanning && error && (
                  <div className="bg-surface-bright border border-outline-variant rounded-lg px-6 py-8 flex flex-col items-center text-center">
                    {isCropping && uploadedImagePreview !== 'pdf-preview' ? (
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
                          {uploadedImagePreview === 'pdf-preview' ? (
                            <FileText size={26} strokeWidth={1.5} className="text-on-surface-variant" aria-hidden="true" />
                          ) : (
                            <img
                              src={uploadedImagePreview}
                              alt={t('scanner.aria.uploadedAttempt')}
                              className="w-full h-full object-contain opacity-75"
                            />
                          )}
                        </div>

                        <p className="text-sm font-semibold text-on-surface mb-1">
                          {t('scanner.couldNotRead')}
                        </p>
                        <p className="text-[13px] text-on-surface-variant max-w-sm leading-relaxed mb-5">
                          {error.startsWith('scanner.') ? t(error) : error || t('scanner.couldNotReadDesc')}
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

                {/* State 3: Clean Dropzone */}
                {!uploadedImagePreview && !isProcessingImage && !isDeepScanning && (
                  <div
                    ref={dropZoneRef}
                    role="button"
                    tabIndex={0}
                    aria-label={t('scanner.dropImage')}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`group relative rounded-lg px-6 py-9 sm:py-11 flex flex-col items-center justify-center text-center border transition-colors duration-150 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${isDragging
                      ? 'bg-[#eff6ff] border-[#2563eb]'
                      : 'bg-surface-bright border-outline-variant hover:border-zinc-400'
                      }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t-2 border-l-2 transition-colors duration-150 ${isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
                        }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t-2 border-r-2 transition-colors duration-150 ${isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
                        }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b-2 border-l-2 transition-colors duration-150 ${isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
                        }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b-2 border-r-2 transition-colors duration-150 ${isDragging ? 'border-[#2563eb]' : 'border-zinc-300 group-hover:border-primary'
                        }`}
                    />

                    <ScanLine size={26} strokeWidth={1.5} className="text-on-surface mb-3.5" aria-hidden="true" />

                    <h2 className="text-[15px] sm:text-base font-semibold text-on-surface mb-1">
                      {t('scanner.dropImage')}
                    </h2>
                    <p className="text-[13px] text-on-surface-variant mb-5 max-w-md">
                      {t('scanner.dropSubtitle')}
                    </p>

                    <div
                      className="flex flex-wrap items-center justify-center gap-2 mb-5"
                      onClick={(e) => e.stopPropagation()}
                    >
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
