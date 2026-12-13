import React from 'react';
import {
  Camera,
  AlertTriangle,
  SwitchCamera,
  Zap,
  ZapOff,
  ZoomIn,
  Pause,
  Play,
  ScanLine,
  Square,
  Loader2,
  Lock,
  RefreshCw,
  Image as ImageIcon,
} from 'lucide-react';
import type { QRScannerEngine } from './useQRScannerEngine';

export function ScannerCameraView({ engine }: { engine: QRScannerEngine }) {
  const {
    t,
    activeTab,
    isScanning,
    error,
    setCameraRequested,
    handleTabChange,
    readerElementId,
    isFrameFrozen,
    permissionBrowserTab,
    setPermissionBrowserTab,
    startCamera,
    selectedCameraId,
    setSelectedCameraId,
    availableCameras,
    cameraBatchMode,
    setCameraBatchMode,
    batchScannedCount,
    switchCamera,
    hasTorch,
    torchOn,
    toggleTorch,
    hasZoom,
    currentZoom,
    zoomRange,
    toggleZoom,
    toggleFreezeFrame,
    handleDeepScanCameraFrame,
    isDeepScanning,
    stopCamera,
    scanResult,
    uploadedImagePreview,
    loadSampleQR,
    resetScanner,
  } = engine;

  return (
              <div
                role="tabpanel"
                id="panel-camera"
                aria-labelledby="tab-camera"
                hidden={activeTab !== 'camera'}
                className={activeTab === 'camera' ? 'flex flex-1 flex-col' : 'hidden'}
              >
                <div className="relative flex flex-1 min-h-[340px] flex-col justify-center bg-primary text-on-primary rounded-lg overflow-hidden">
                  <div className={isScanning ? 'w-full max-w-[420px] mx-auto aspect-square relative bg-zinc-950' : 'sr-only'}>
                    <div id={readerElementId} className="w-full h-full" />

                    {isScanning && (
                      <>
                        <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2 py-1 rounded-sm bg-zinc-950/80 border border-white/15 font-mono text-[10px] tracking-wider text-white uppercase">
                          <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" aria-hidden="true" />
                          <span>
                            {cameraBatchMode && batchScannedCount > 0
                              ? t('scanner.batchCountLabel').replace('{count}', String(batchScannedCount))
                              : t('scanner.liveBadge')}
                          </span>
                        </div>

                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8 z-10">
                          <div className="w-48 h-48 sm:w-56 sm:h-56 relative">
                            <span className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-white" />
                            <span className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-white" />
                            <span className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-white" />
                            <span className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-white" />
                            <div
                              className="w-full h-px bg-white/75 absolute left-0"
                              style={{ animation: 'qr-reticle-sweep 2.2s ease-in-out infinite' }}
                            />
                          </div>
                        </div>

                        <div className="absolute bottom-3 inset-x-3 z-20 flex justify-center">
                          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-zinc-950/85 border border-white/15 backdrop-blur-xs">
                            {hasTorch && (
                              <button
                                type="button"
                                onClick={toggleTorch}
                                title={torchOn ? t('scanner.aria.flashlightOff') : t('scanner.aria.flashlightOn')}
                                aria-label={t('scanner.aria.toggleFlashlight')}
                                className={`p-2 rounded-sm transition-colors cursor-pointer ${torchOn ? 'bg-white text-zinc-950' : 'text-white hover:bg-white/15'
                                  }`}
                              >
                                {torchOn ? <Zap size={15} /> : <ZapOff size={15} />}
                              </button>
                            )}

                            {hasZoom && (
                              <button
                                type="button"
                                onClick={toggleZoom}
                                title={t('scanner.aria.zoomToggle')}
                                aria-label={t('scanner.aria.zoomToggle')}
                                className={`px-2 py-1.5 rounded-sm font-mono text-xs flex items-center gap-1 transition-colors cursor-pointer ${currentZoom > 1.05 ? 'bg-white text-zinc-950' : 'text-white hover:bg-white/15'
                                  }`}
                              >
                                <ZoomIn size={14} aria-hidden="true" />
                                <span>{`${Number(currentZoom.toFixed(1))}x`}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={toggleFreezeFrame}
                              title={isFrameFrozen ? t('scanner.resumeFrame') : t('scanner.freezeFrame')}
                              aria-label={isFrameFrozen ? t('scanner.resumeFrame') : t('scanner.freezeFrame')}
                              className={`p-2 rounded-sm transition-colors cursor-pointer ${isFrameFrozen ? 'bg-white text-zinc-950' : 'text-white hover:bg-white/15'}`}
                            >
                              {isFrameFrozen ? <Play size={14} /> : <Pause size={14} />}
                            </button>

                            <button
                              type="button"
                              onClick={handleDeepScanCameraFrame}
                              disabled={isDeepScanning}
                              aria-label={t('scanner.aria.snapshotAria')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-white text-zinc-950 text-xs font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                            >
                              {isDeepScanning ? (
                                <>
                                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                                  <span>{t('scanner.deepScanAnalyzing')}</span>
                                </>
                              ) : (
                                <>
                                  <ScanLine size={13} aria-hidden="true" />
                                  <span>{t('scanner.deepScanCameraBtn')}</span>
                                </>
                              )}
                            </button>

                            <div
                              role="group"
                              aria-label={t('scanner.modeBatch')}
                              className="inline-flex items-center p-0.5 rounded-sm bg-white/10 border border-white/15"
                            >
                              <button
                                type="button"
                                onClick={() => setCameraBatchMode(false)}
                                className={`px-2 py-1 rounded-sm text-[11px] font-medium transition-colors cursor-pointer ${
                                  !cameraBatchMode ? 'bg-white text-zinc-950' : 'text-zinc-200 hover:text-white'
                                }`}
                              >
                                {t('scanner.modeSingle')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setCameraBatchMode(true)}
                                className={`px-2 py-1 rounded-sm text-[11px] font-medium transition-colors cursor-pointer ${
                                  cameraBatchMode ? 'bg-white text-zinc-950' : 'text-zinc-200 hover:text-white'
                                }`}
                              >
                                {t('scanner.modeBatch')}
                              </button>
                            </div>

                            {availableCameras.length > 1 && (
                              <button
                                type="button"
                                onClick={switchCamera}
                                title={t('scanner.aria.switchCameraAria')}
                                aria-label={t('scanner.aria.switchCameraAria')}
                                className="p-2 rounded-sm text-white hover:bg-white/15 transition-colors cursor-pointer"
                              >
                                <SwitchCamera size={15} />
                              </button>
                            )}

                            {availableCameras.length > 1 && (
                              <select
                                value={selectedCameraId || ''}
                                onChange={(e) => setSelectedCameraId(e.target.value)}
                                aria-label={t('scanner.aria.selectLensAria')}
                                className="bg-zinc-900 text-white text-xs font-mono px-2 py-1 rounded-sm border border-white/20 outline-none cursor-pointer max-w-[140px] truncate"
                              >
                                {availableCameras.map((cam) => (
                                  <option key={cam.id} value={cam.id}>
                                    {cam.label}
                                  </option>
                                ))}
                              </select>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setCameraRequested(false);
                                stopCamera();
                              }}
                              title={t('scanner.stopCamera')}
                              aria-label={t('scanner.stopCamera')}
                              className="p-2 rounded-sm text-zinc-300 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                            >
                              <Square size={14} />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {!isScanning && (
                    <div className="relative px-6 py-11 sm:py-14 flex flex-col items-center justify-center text-center">
                      <span aria-hidden="true" className="pointer-events-none absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-white/35" />
                      <span aria-hidden="true" className="pointer-events-none absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-white/35" />
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-white/35" />
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-white/35" />

                      {error ? (
                        <div className="w-full max-w-md flex flex-col items-center">
                          <Lock size={22} strokeWidth={1.75} className="text-zinc-200 mb-3" aria-hidden="true" />
                          <h3 className="text-[15px] font-semibold text-white mb-1">
                            {t('scanner.permBlockedTitle')}
                          </h3>
                          <p className="text-[13px] text-zinc-400 leading-relaxed mb-4">
                            {error.startsWith('scanner.') ? t(error) : error}
                          </p>

                          {error === 'scanner.cameraPermissionDenied' && (
                            <div className="w-full mb-5 text-left">
                              <div className="grid grid-cols-4 p-0.5 rounded-md bg-white/10 border border-white/15 mb-2.5 gap-0.5">
                                {(['chrome', 'safari', 'android', 'firefox'] as const).map((browserKey) => (
                                  <button
                                    key={browserKey}
                                    type="button"
                                    onClick={() => setPermissionBrowserTab(browserKey)}
                                    className={`px-2 py-1 rounded-sm text-[11px] font-medium transition-colors cursor-pointer truncate ${permissionBrowserTab === browserKey
                                      ? 'bg-white text-zinc-950'
                                      : 'text-zinc-300 hover:text-white'
                                      }`}
                                  >
                                    {t(`scanner.browsers.${browserKey}`)}
                                  </button>
                                ))}
                              </div>

                              <ol className="bg-zinc-900/90 border border-white/15 rounded-md p-3.5 space-y-2 text-xs text-zinc-200">
                                {permissionBrowserTab === 'chrome' && (
                                  <>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">01</span>
                                      <span>{t('scanner.permChromeStep1')}</span>
                                    </li>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">02</span>
                                      <span>{t('scanner.permChromeStep2')}</span>
                                    </li>
                                  </>
                                )}
                                {permissionBrowserTab === 'safari' && (
                                  <>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">01</span>
                                      <span>{t('scanner.permSafariStep1')}</span>
                                    </li>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">02</span>
                                      <span>{t('scanner.permSafariStep2')}</span>
                                    </li>
                                  </>
                                )}
                                {permissionBrowserTab === 'android' && (
                                  <>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">01</span>
                                      <span>{t('scanner.permAndroidStep1')}</span>
                                    </li>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">02</span>
                                      <span>{t('scanner.permAndroidStep2')}</span>
                                    </li>
                                  </>
                                )}
                                {permissionBrowserTab === 'firefox' && (
                                  <>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">01</span>
                                      <span>{t('scanner.permFirefoxStep1')}</span>
                                    </li>
                                    <li className="flex items-baseline gap-2.5">
                                      <span className="font-mono text-[11px] text-zinc-400">02</span>
                                      <span>{t('scanner.permFirefoxStep2')}</span>
                                    </li>
                                  </>
                                )}
                              </ol>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                            {error === 'scanner.cameraPermissionDenied' ? (
                              <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md text-[13px] font-medium hover:opacity-90 cursor-pointer"
                              >
                                <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                                <span>{t('scanner.reloadAndEnable')}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setCameraRequested(true);
                                  startCamera(selectedCameraId || undefined);
                                }}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md text-[13px] font-medium hover:opacity-90 cursor-pointer"
                              >
                                <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                                <span>{t('scanner.retryCamera')}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleTabChange('file')}
                              className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-white/25 text-white rounded-md text-[13px] font-medium hover:bg-white/10 cursor-pointer"
                            >
                              <ImageIcon size={14} strokeWidth={1.75} aria-hidden="true" />
                              <span>{t('scanner.uploadFile')}</span>
                            </button>
                          </div>
                        </div>
                      ) : scanResult ? (
                        <div className="max-w-sm flex flex-col items-center">
                          {uploadedImagePreview && uploadedImagePreview !== 'pdf-preview' ? (
                            <div className="mb-4 h-36 w-36 rounded-lg overflow-hidden border border-white/20 bg-zinc-900">
                              <img
                                src={uploadedImagePreview}
                                alt={t('scanner.aria.uploadedPreview')}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <Camera size={26} strokeWidth={1.6} className="text-white mb-3" aria-hidden="true" />
                          )}
                          <p className="text-[15px] font-semibold text-white mb-1">
                            {t('scanner.toasts.qrDecodedSuccess')}
                          </p>
                          <p className="text-[13px] text-zinc-400 mb-5">
                            {t('scanner.cameraScanDesc')}
                          </p>

                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                resetScanner();
                                setCameraRequested(true);
                                startCamera(selectedCameraId || undefined);
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md text-[13px] font-medium hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                            >
                              <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                              <span>{t('scanner.scanAgainCamera')}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTabChange('file')}
                              className="inline-flex items-center gap-2 px-4 py-2 border border-white/25 text-zinc-200 rounded-md text-[13px] font-medium hover:bg-white/10 cursor-pointer"
                            >
                              <span>{t('scanner.uploadFile')}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="max-w-sm flex flex-col items-center">
                          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white mb-3.5">
                            <Camera size={22} strokeWidth={1.6} aria-hidden="true" />
                          </div>
                          <p className="text-[15px] font-semibold text-white mb-1">
                            {t('scanner.liveCameraScanner')}
                          </p>
                          <p className="text-[13px] text-zinc-400 mb-5">
                            {t('scanner.cameraScanDesc')}
                          </p>

                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCameraRequested(true);
                                startCamera(selectedCameraId || undefined);
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md text-[13px] font-medium hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                            >
                              <Play size={15} strokeWidth={1.75} aria-hidden="true" />
                              <span>{t('scanner.startCamera')}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => loadSampleQR('url')}
                              className="inline-flex items-center gap-2 px-4 py-2 border border-white/25 text-zinc-200 rounded-md text-[13px] font-medium hover:bg-white/10 cursor-pointer"
                            >
                              <span>{t('scanner.trySampleInstead')}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {isScanning && (
                  <p className="mt-3 text-center text-xs text-on-surface-variant">
                    {t('scanner.cameraHint')}
                  </p>
                )}
              </div>
  );
}
