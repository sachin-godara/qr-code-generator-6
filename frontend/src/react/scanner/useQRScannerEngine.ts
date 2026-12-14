import React, { useEffect, useState, useRef, useCallback } from 'react';
import { yieldToMain } from '@/utils/yieldToMain';
import type {
  Html5Qrcode as Html5QrcodeType,
  Html5QrcodeSupportedFormats as Html5QrcodeSupportedFormatsType,
} from 'html5-qrcode';

let html5QrcodeModulePromise: Promise<typeof import('html5-qrcode')> | null = null;
function loadHtml5Qrcode() {
  if (!html5QrcodeModulePromise) {
    html5QrcodeModulePromise = import('html5-qrcode');
  }
  return html5QrcodeModulePromise;
}
import {
  scanQRImageBackend,
  scanQRImageDetailedBackend,
  resolveShortUrlBackend,
  API_BASE
} from '../../services/qrApi';
import {
  type ParsedQRType,
  type URLSafetyReport,
  type DetectedCode,
  type ScanCropRect,
  evaluateURLSafety,
  type ParsedQRData,
  type ScanHistoryItem,
  parseQRContent,
  getCreatorUrl,
  svgFileToPngFile,
  prepareImageForScanning,
  normalizeImageForScan,
  normalizeBarcodeFormat,
  formatBarcodeLabel,
  formatICSDate,
  captureVideoFrame,
  detectBarcodesNative,
  detectBarcodeNative,
  serializeToVCard,
  serializeHistoryToCsv,
  serializeHistoryToTxt,
  getHistoryTagLabel,
  generateLocalQRSvg,
  generateLocalQRPngBlob,
  generateSampleEan13Svg
} from './scannerUtils';
import RegionCropOverlay from './RegionCropOverlay';
import { TranslationProvider, useTranslation } from '../../i18n/useTranslation';

const STORAGE_KEY = 'genqr_scan_history_v1';
const TAB_PREF_KEY = 'genqr_scanner_tab';
const LOCAL_ONLY_PREF_KEY = 'genqr_scanner_local_only';
const MAX_HISTORY_ITEMS = 50;
const MAX_BATCH_FILES = 10;

export interface ScannerPreviewMeta {
  filename: string;
  dimensions?: string;
  source: 'file' | 'sample' | 'camera' | 'history';
  isBarcode?: boolean;
  sampleSvg?: string;
}

export function isPdfDocumentFile(file?: File | null): boolean {
  if (!file) return false;
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function isSupportedScanFile(file: File): boolean {
  return (
    file.type.startsWith('image/') ||
    file.name.toLowerCase().endsWith('.svg') ||
    isPdfDocumentFile(file)
  );
}

function getSupportedFormatsForHtml5(
  formatsEnum: typeof Html5QrcodeSupportedFormatsType
): Html5QrcodeSupportedFormatsType[] {
  const enumValues = Object.values(formatsEnum || {}).filter(
    (v): v is Html5QrcodeSupportedFormatsType => typeof v === 'number'
  );
  return enumValues.length > 0 ? enumValues : [formatsEnum.QR_CODE];
}

function getHistoryItemTitle(item: ScanHistoryItem, t: (key: string) => string): string {
  if (item.type === 'vcard') {
    if (!item.title || item.title === 'Contact Card (vCard)' || item.title === 'vCard Contact' || item.title === 'vCard') {
      return t('scanner.badges.contactCard');
    }
  } else if (item.type === 'whatsapp') {
    if (!item.title || item.title === 'WhatsApp: Direct Chat' || item.title === 'WhatsApp' || item.title.includes('Direct Chat')) {
      return t('scanner.badges.whatsappChat');
    }
  } else if (item.type === 'wifi') {
    if (!item.title || item.title === 'WiFi: Unknown WiFi' || item.title === 'WiFi: WiFi Network' || item.title === 'WiFi') {
      return t('scanner.badges.wifiCredentials');
    }
  } else if (item.type === 'geo') {
    if (!item.title || item.title === 'Google Maps Location' || item.title === 'Location' || item.title.startsWith('Location:')) {
      return t('scanner.badges.mapLocation');
    }
  } else if (item.type === 'event') {
    if (!item.title || item.title === 'Calendar Event' || item.title === 'Event') {
      return t('scanner.badges.calendarEvent');
    }
  } else if (item.type === 'otpauth') {
    if (!item.title || item.title === '2FA Authenticator') {
      return t('scanner.badges.otpAuth');
    }
  }
  return item.title || t('scanner.results.decodedContent');
}


export function useQRScannerEngine() {
  const { t, locale } = useTranslation();
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<ParsedQRData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [activeTab, setActiveTab] = useState<'file' | 'camera'>('file');
  const [cameraRequested, setCameraRequested] = useState(false);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDeepScanning, setIsDeepScanning] = useState(false);
  const [deepScanStep, setDeepScanStep] = useState<string>(() => t('scanner.deepScanAnalyzing'));
  const [isGeneratingDownloadQR, setIsGeneratingDownloadQR] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showOtpSecret, setShowOtpSecret] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'result' | 'history'>('result');
  const showHistory = inspectorTab === 'history';
  const setShowHistory = useCallback((val: React.SetStateAction<boolean>) => {
    setInspectorTab((prev) => {
      const nextBool = typeof val === 'function' ? val(prev === 'history') : val;
      return nextBool ? 'history' : 'result';
    });
  }, []);
  const [previewMeta, setPreviewMeta] = useState<ScannerPreviewMeta | null>(null);
  const [decodeDurationMs, setDecodeDurationMs] = useState<number | null>(null);
  const [decodeSource, setDecodeSource] = useState<'local' | 'server' | 'sample' | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedInline, setCopiedInline] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  // Privacy & advanced scanner addons
  const [localOnly, setLocalOnly] = useState(false);
  const [detectedMatches, setDetectedMatches] = useState<DetectedCode[]>([]);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [failedFile, setFailedFile] = useState<File | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [isResolvingUrl, setIsResolvingUrl] = useState(false);
  const [resolvedUrlInfo, setResolvedUrlInfo] = useState<{
    finalUrl: string;
    safety: URLSafetyReport;
  } | null>(null);
  const [resolveUrlError, setResolveUrlError] = useState<string | null>(null);

  // Camera capabilities & continuous batch scanning
  const [availableCameras, setAvailableCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasTorch, setHasTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [hasZoom, setHasZoom] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(1);
  const [zoomRange, setZoomRange] = useState({ min: 1, max: 2, step: 0.1 });
  const [permissionBrowserTab, setPermissionBrowserTab] = useState<'chrome' | 'safari' | 'android' | 'firefox'>('chrome');
  const [cameraBatchMode, setCameraBatchMode] = useState(false);
  const [batchScannedCount, setBatchScannedCount] = useState(0);
  const [isFrameFrozen, setIsFrameFrozen] = useState(false);

  const scannerRef = useRef<Html5QrcodeType | null>(null);
  const isTransitioningRef = useRef(false);
  const lastBatchScanRef = useRef<{ text: string; time: number } | null>(null);
  const cameraBatchModeRef = useRef(cameraBatchMode);
  cameraBatchModeRef.current = cameraBatchMode;
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const isScanningRef = useRef(isScanning);
  isScanningRef.current = isScanning;
  const scanResultRef = useRef(scanResult);
  scanResultRef.current = scanResult;
  const showHistoryRef = useRef(showHistory);
  showHistoryRef.current = showHistory;
  const isCroppingRef = useRef(isCropping);
  isCroppingRef.current = isCropping;
  const readerElementId = 'qr-reader';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const uploadTabRef = useRef<HTMLButtonElement>(null);
  const cameraTabRef = useRef<HTMLButtonElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  useEffect(() => {
    try {
      if (typeof navigator !== 'undefined') {
        setCanNativeShare(typeof navigator.share === 'function');
        const ua = navigator.userAgent.toLowerCase();
        if (ua.includes('iphone') || ua.includes('ipad') || (ua.includes('safari') && !ua.includes('chrome') && !ua.includes('android'))) {
          setPermissionBrowserTab('safari');
        } else if (ua.includes('android')) {
          setPermissionBrowserTab('android');
        } else if (ua.includes('firefox')) {
          setPermissionBrowserTab('firefox');
        } else {
          setPermissionBrowserTab('chrome');
        }
      }

      const urlParams = new URLSearchParams(window.location.search);
      const queryTab = urlParams.get('tab');
      const hash = window.location.hash.replace('#', '');
      if (queryTab === 'camera' || hash === 'camera') {
        setActiveTab('camera');
      }

      const savedHistory = localStorage.getItem(STORAGE_KEY);
      if (savedHistory) {
        setScanHistory(JSON.parse(savedHistory));
      }
      const savedLocalOnly = localStorage.getItem(LOCAL_ONLY_PREF_KEY);
      if (savedLocalOnly === 'true') {
        setLocalOnly(true);
      }
    } catch (e) {
      console.warn('Initial hydration load warning:', e);
    }
  }, []);

  const toggleLocalOnly = () => {
    setLocalOnly((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(LOCAL_ONLY_PREF_KEY, String(next));
      } catch {}
      return next;
    });
  };

  const isScannerRunning = () => {
    if (!scannerRef.current) return false;
    try {
      return scannerRef.current.getState() === 2;
    } catch {
      return (scannerRef.current as any).isScanning === true;
    }
  };

  const hardStopMediaTracks = () => {
    try {
      const videoEl = document.querySelector(`#${readerElementId} video`) as HTMLVideoElement | null;
      if (videoEl && videoEl.srcObject) {
        const stream = videoEl.srcObject as MediaStream;
        stream.getTracks().forEach((track) => {
          try { track.stop(); } catch { }
        });
        videoEl.srcObject = null;
      }
    } catch { }
  };

  const stopCamera = useCallback(async () => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;

    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState();
        if (state === 2) {
          await scannerRef.current.stop();
        }
      }
    } catch (e) {
      console.warn('Could not gracefully stop Html5Qrcode:', e);
    } finally {
      hardStopMediaTracks();
      setIsScanning(false);
      setTorchOn(false);
      setIsFrameFrozen(false);
      setBatchScannedCount(0);
      lastBatchScanRef.current = null;
      isTransitioningRef.current = false;
    }
  }, []);

  const handleTabChange = useCallback(
    (newTab: 'file' | 'camera', autoStartCamera = true) => {
      setError(null);
      setScanResult(null);
      setParsedData(null);
      setDetectedMatches([]);
      setActiveMatchIndex(0);
      setFailedFile(null);
      setIsCropping(false);
      setResolvedUrlInfo(null);
      setResolveUrlError(null);
      setShowPassword(false);
      setShowOtpSecret(false);
      setShowRawJson(false);
      setCopiedInline(false);
      setInspectorTab('result');
      setPreviewMeta(null);
      setDecodeDurationMs(null);
      setDecodeSource(null);
      setUploadedImagePreview((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return null;
      });
      setIsProcessingImage(false);

      if (newTab === 'camera') {
        setCameraRequested(autoStartCamera);
      } else {
        setCameraRequested(false);
        stopCamera();
      }
      setActiveTab(newTab);
      try {
        sessionStorage.setItem(TAB_PREF_KEY, newTab);
      } catch { }
    },
    [stopCamera]
  );

  const saveToHistory = useCallback((parsed: ParsedQRData) => {
    try {
      const newItem: ScanHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        raw: parsed.raw,
        type: parsed.type,
        title: parsed.title,
        timestamp: Date.now(),
        format: parsed.format,
        isJson: parsed.isJson
      };
      setScanHistory((prev) => {
        const filtered = prev.filter((item) => item.raw !== parsed.raw);
        const updated = [newItem, ...filtered].slice(0, MAX_HISTORY_ITEMS);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    } catch { }
  }, []);

  const clearHistory = () => {
    setScanHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
      showToast(t('scanner.toasts.scanHistoryCleared'));
    } catch { }
  };

  const deleteHistoryItem = (id: string) => {
    setScanHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch { }
      return updated;
    });
  };

  const buildPreviewMetaForPayload = useCallback(
    (raw: string, type?: ParsedQRType, format?: string, filename?: string, source: ScannerPreviewMeta['source'] = 'history'): ScannerPreviewMeta => {
      const isEan13 = (type === 'barcode' || format === 'EAN_13') && /^\d{13}$/.test(raw.trim());
      let sampleSvg: string | undefined;
      try {
        sampleSvg = isEan13 ? generateSampleEan13Svg(raw.trim()) : generateLocalQRSvg(raw);
      } catch {
        sampleSvg = undefined;
      }
      return {
        filename: filename || (isEan13 ? 'barcode-ean13.svg' : 'decoded-qr.svg'),
        dimensions: isEan13 ? '960 × 480 px' : '1024 × 1024 px',
        source,
        isBarcode: isEan13,
        sampleSvg
      };
    },
    []
  );

  const restoreFromHistory = (item: ScanHistoryItem) => {
    stopCamera();
    setCameraRequested(false);
    setActiveTab('file');
    setError(null);
    setDetectedMatches([]);
    setActiveMatchIndex(0);
    setResolvedUrlInfo(null);
    setResolveUrlError(null);
    setShowOtpSecret(false);
    setShowRawJson(false);
    setScanResult(item.raw);
    const parsed = parseQRContent(item.raw, item.format);
    setParsedData(parsed);
    setUploadedImagePreview((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setPreviewMeta(buildPreviewMetaForPayload(item.raw, parsed.type, item.format, getHistoryItemTitle(item, t), 'history'));
    setDecodeSource('local');
    setDecodeDurationMs(null);
    setInspectorTab('result');
    setCopiedInline(false);
  };

  const selectDetectedMatch = (index: number, list: DetectedCode[] = detectedMatches) => {
    const match = list[index];
    if (!match) return;
    setActiveMatchIndex(index);
    setScanResult(match.rawValue);
    const parsed = parseQRContent(match.rawValue, match.format);
    setParsedData(parsed);
    setShowPassword(false);
    setShowOtpSecret(false);
    setShowRawJson(false);
    setResolvedUrlInfo(null);
    setResolveUrlError(null);
    setCopiedInline(false);
    saveToHistory(parsed);
  };

  const captureCameraThumbnail = useCallback(() => {
    try {
      const video = document.querySelector(`#${readerElementId} video`) as HTMLVideoElement | null;
      if (!video || !video.videoWidth || !video.videoHeight) return;
      const canvas = document.createElement('canvas');
      const maxDim = 640;
      const scale = Math.min(1, maxDim / video.videoWidth, maxDim / video.videoHeight);
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setUploadedImagePreview((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return dataUrl;
      });
      setPreviewMeta({
        filename: t('scanner.cameraCapturedLabel'),
        dimensions: `${video.videoWidth} × ${video.videoHeight} px`,
        source: 'camera'
      });
    } catch { }
  }, [t]);

  const handleScanSuccess = useCallback(
    (decodedInput: string | DetectedCode[], isSample = false, detectedFormat?: string) => {
      if (!isSample && activeTabRef.current === 'camera' && isScanningRef.current) {
        captureCameraThumbnail();
      }
      stopCamera();
      const matches: DetectedCode[] = Array.isArray(decodedInput)
        ? decodedInput
        : [{ rawValue: decodedInput, format: normalizeBarcodeFormat(detectedFormat) || 'QR_CODE' }];

      const primary = matches[0];
      if (!primary) return;

      setDetectedMatches(matches);
      setActiveMatchIndex(0);
      setFailedFile(null);
      setIsCropping(false);
      setResolvedUrlInfo(null);
      setResolveUrlError(null);
      setShowPassword(false);
      setShowOtpSecret(false);
      setShowRawJson(false);
      setInspectorTab('result');
      setScanResult(primary.rawValue);
      const parsed = parseQRContent(primary.rawValue, primary.format);
      setParsedData(parsed);
      setCopiedInline(false);
      saveToHistory(parsed);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(60); } catch { }
      }
      if (!isSample) {
        showToast(t('scanner.toasts.qrDecodedSuccess'));
      }
    },
    [captureCameraThumbnail, saveToHistory, showToast, stopCamera, t]
  );

  const handleCameraDecode = useCallback(
    (decodedText: string, decodedResult?: any) => {
      const fmt = normalizeBarcodeFormat(decodedResult?.result?.format?.formatName) || 'QR_CODE';
      if (cameraBatchModeRef.current) {
        const now = Date.now();
        const prev = lastBatchScanRef.current;
        if (prev && prev.text === decodedText && now - prev.time < 1800) {
          return;
        }
        lastBatchScanRef.current = { text: decodedText, time: now };
        const parsed = parseQRContent(decodedText, fmt);
        saveToHistory(parsed);
        setBatchScannedCount((c) => c + 1);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try { navigator.vibrate(40); } catch { }
        }
        showToast(t('scanner.toasts.batchLoggedToast'));
        return;
      }
      handleScanSuccess([{ rawValue: decodedText, format: fmt }]);
    },
    [handleScanSuccess, saveToHistory, showToast, t]
  );

  const startCamera = useCallback(
    async (cameraId?: string, customFacingMode?: 'environment' | 'user') => {
      if (isTransitioningRef.current) return;
      if (isScannerRunning()) return;

      try {
        isTransitioningRef.current = true;
        setError(null);

        const container = document.getElementById(readerElementId);
        if (!container) {
          throw new Error('Camera container not found in DOM');
        }

        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await loadHtml5Qrcode();

        if (!scannerRef.current) {
          scannerRef.current = new Html5Qrcode(readerElementId, {
            formatsToSupport: getSupportedFormatsForHtml5(Html5QrcodeSupportedFormats),
            verbose: false,
            experimentalFeatures: { useBarCodeDetectorIfSupported: true }
          });
        }

        const scanConfig = {
          fps: 15,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const minDim = Math.min(viewfinderWidth, viewfinderHeight);
            return { width: Math.round(minDim * 0.75), height: Math.round(minDim * 0.75) };
          },
          aspectRatio: 1.0
        };

        const targetFacing = customFacingMode || facingMode;

        try {
          await scannerRef.current.start(
            cameraId ? { deviceId: { exact: cameraId } } : { facingMode: targetFacing },
            scanConfig,
            (decodedText, decodedResult) => handleCameraDecode(decodedText, decodedResult),
            () => { }
          );
        } catch (firstErr) {
          console.warn('First camera start attempt failed, trying fallback:', firstErr);
          const fallbackFacing = targetFacing === 'environment' ? 'user' : 'environment';
          await scannerRef.current.start(
            { facingMode: fallbackFacing },
            scanConfig,
            (decodedText, decodedResult) => handleCameraDecode(decodedText, decodedResult),
            () => { }
          );
        }

        setIsScanning(true);

        Html5Qrcode.getCameras()
          .then((cameras) => {
            if (cameras && cameras.length > 0) {
              setAvailableCameras(
                cameras.map((c) => ({ id: c.id, label: c.label || `Camera ${c.id.substring(0, 5)}` }))
              );
            }
          })
          .catch(() => { });

        try {
          const capabilities = (scannerRef.current as any).getRunningTrackCameraCapabilities?.();
          setHasTorch(Boolean(capabilities?.torchFeature?.()?.isSupported?.()));
          const zoomFeat = capabilities?.zoomFeature?.();
          if (zoomFeat?.isSupported?.()) {
            setHasZoom(true);
            setZoomRange({
              min: zoomFeat.min?.() || 1,
              max: zoomFeat.max?.() || 2,
              step: zoomFeat.step?.() || 0.1
            });
          } else {
            setHasZoom(false);
          }
        } catch {
          setHasTorch(false);
          setHasZoom(false);
        }
      } catch (err: any) {
        console.error('Camera start error:', err);
        setIsScanning(false);
        const errMsg = String(err);
        if (err?.name === 'NotAllowedError' || errMsg.includes('Permission') || errMsg.includes('denied')) {
          setError('scanner.cameraPermissionDenied');
        } else if (err?.name === 'NotFoundError' || errMsg.includes('device not found') || errMsg.includes('Requested device not found')) {
          setError('scanner.cameraNotFound');
        } else if (typeof location !== 'undefined' && location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
          setError('scanner.cameraHttpsRequired');
        } else {
          setError('scanner.cameraUnavailable');
        }
      } finally {
        isTransitioningRef.current = false;
      }
    },
    [facingMode, handleCameraDecode]
  );

  const switchCamera = () => {
    if (isTransitioningRef.current) return;

    if (availableCameras.length > 1) {
      const currentIndex = availableCameras.findIndex((c) => c.id === selectedCameraId);
      const nextIndex = currentIndex === -1 ? 1 : (currentIndex + 1) % availableCameras.length;
      const nextCam = availableCameras[nextIndex];
      setSelectedCameraId(nextCam.id);
      showToast(t('scanner.toasts.switchedCamera'));
    } else {
      const nextMode = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextMode);
      setSelectedCameraId(null);
      showToast(t('scanner.toasts.flippedCamera'));
    }
  };

  const toggleTorch = async () => {
    if (!scannerRef.current || !isScannerRunning()) return;
    try {
      await (scannerRef.current as any).applyVideoConstraints({
        advanced: [{ torch: !torchOn }]
      });
      setTorchOn(!torchOn);
    } catch (e) {
      console.warn('Could not toggle torch:', e);
    }
  };

  const toggleZoom = async () => {
    if (!scannerRef.current || !isScannerRunning() || !hasZoom) return;
    const rawSteps = [1, 1.5, 2, 3].filter(
      (z) => z >= zoomRange.min - 0.01 && z <= zoomRange.max + 0.01
    );
    const steps = rawSteps.length >= 2 ? rawSteps : [zoomRange.min, Math.min(2.0, zoomRange.max)];
    const nextIdx = steps.findIndex((s) => s > currentZoom + 0.05);
    const targetZoom = nextIdx !== -1 ? steps[nextIdx] : steps[0];
    try {
      await (scannerRef.current as any).applyVideoConstraints({
        advanced: [{ zoom: targetZoom }]
      });
      setCurrentZoom(targetZoom);
    } catch (e) {
      console.warn('Could not apply zoom:', e);
    }
  };

  const toggleFreezeFrame = () => {
    if (!scannerRef.current) return;
    try {
      const scanner: any = scannerRef.current;
      if (isFrameFrozen) {
        scanner.resume?.();
        setIsFrameFrozen(false);
      } else {
        scanner.pause?.(true);
        setIsFrameFrozen(true);
      }
    } catch (e) {
      console.warn('Could not toggle camera freeze:', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'camera' && cameraRequested && !scanResult) {
      const timer = setTimeout(() => {
        startCamera(selectedCameraId || undefined, facingMode);
      }, 50);
      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    } else {
      stopCamera();
    }
  }, [activeTab, cameraRequested, scanResult, selectedCameraId, facingMode, startCamera, stopCamera]);

  useEffect(() => {
    const handleUnload = () => {
      hardStopMediaTracks();
    };
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      hardStopMediaTracks();
    };
  }, []);

  const ensureHtml5Scanner = async () => {
    const { Html5Qrcode, Html5QrcodeSupportedFormats } = await loadHtml5Qrcode();
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode(readerElementId, {
        formatsToSupport: getSupportedFormatsForHtml5(Html5QrcodeSupportedFormats),
        verbose: false,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true
        }
      });
    }
    return scannerRef.current;
  };

  const scanFileWithHtml5 = async (targetFile: File): Promise<DetectedCode> => {
    const scanner = (await ensureHtml5Scanner()) as any;
    if (typeof scanner.scanFileV2 === 'function') {
      const res = await scanner.scanFileV2(targetFile, false);
      return {
        rawValue: res.decodedText,
        format: normalizeBarcodeFormat(res?.result?.format?.formatName) || 'QR_CODE'
      };
    }
    const decodedText = await scanner.scanFile(targetFile, false);
    return { rawValue: decodedText, format: 'QR_CODE' };
  };

  const tryDetectNativeOnFile = async (targetFile: File): Promise<DetectedCode[]> => {
    if (typeof window === 'undefined' || !('BarcodeDetector' in window) || typeof createImageBitmap !== 'function') {
      return [];
    }
    try {
      const bmp = await createImageBitmap(targetFile);
      try {
        return await detectBarcodesNative(bmp);
      } finally {
        if ('close' in bmp && typeof (bmp as any).close === 'function') {
          (bmp as any).close();
        }
      }
    } catch {
      return [];
    }
  };

  const handleDeepScanCameraFrame = async () => {
    if (!isScannerRunning()) return;
    const container = document.getElementById(readerElementId);
    const video = container?.querySelector('video') as HTMLVideoElement | null;
    if (!video) {
      showToast(t('scanner.cameraUnavailable'));
      return;
    }

    try {
      setIsDeepScanning(true);
      setDeepScanStep(t('scanner.deepScanAnalyzing'));
      setError(null);

      const nativeMatches = await detectBarcodesNative(video);
      if (nativeMatches.length > 0) {
        setDecodeSource('local');
        setDecodeDurationMs(12);
        handleScanSuccess(nativeMatches);
        return;
      }

      if (localOnly) {
        setError(t('scanner.deepScanFrameFailed'));
        return;
      }

      const frameFile = await captureVideoFrame(video);
      if (!frameFile) {
        throw new Error(t('scanner.deepScanFrameFailed'));
      }

      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const backendMatches = await scanQRImageDetailedBackend(frameFile);
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      setDecodeSource('server');
      setDecodeDurationMs(Math.max(1, Math.round(t1 - t0)));
      handleScanSuccess(backendMatches);
    } catch {
      setError(t('scanner.deepScanFrameFailed'));
    } finally {
      setIsDeepScanning(false);
    }
  };

  const scanWithFallback = async (
    file: File,
    options?: { cropRect?: ScanCropRect; rotateDeg?: 0 | 90 | 180 | 270; invert?: boolean }
  ): Promise<DetectedCode[]> => {
    if (options?.cropRect || options?.rotateDeg || options?.invert) {
      const cropped = await normalizeImageForScan(file, {
        maxDim: 1200,
        quietZonePx: 32,
        cropRect: options.cropRect,
        rotateDeg: options.rotateDeg,
        invert: Boolean(options.invert)
      });
      const nativeCropped = await tryDetectNativeOnFile(cropped);
      if (nativeCropped.length > 0) return nativeCropped;
      try {
        return [await scanFileWithHtml5(cropped)];
      } catch { }

      const croppedAlt = await normalizeImageForScan(file, {
        maxDim: 1200,
        quietZonePx: 32,
        cropRect: options.cropRect,
        rotateDeg: options.rotateDeg,
        invert: !Boolean(options.invert)
      });
      return [await scanFileWithHtml5(croppedAlt)];
    }

    // Pass 0: Hardware-accelerated BarcodeDetector on original bitmap
    const nativeRaw = await tryDetectNativeOnFile(file);
    if (nativeRaw.length > 0) return nativeRaw;

    // Pass 1: Html5Qrcode / ZXing raw scan
    await yieldToMain();
    try {
      return [await scanFileWithHtml5(file)];
    } catch { }

    // Pass 2: White alpha-composited + 32px synthetic quiet zone
    await yieldToMain();
    const paddedFile = await normalizeImageForScan(file, { maxDim: 1200, quietZonePx: 32 });
    if (paddedFile !== file) {
      const nativePadded = await tryDetectNativeOnFile(paddedFile);
      if (nativePadded.length > 0) return nativePadded;
      try {
        return [await scanFileWithHtml5(paddedFile)];
      } catch { }
    }

    // Pass 3: Inverted (dark-mode QR) + white composite + quiet zone
    await yieldToMain();
    const invertedFile = await normalizeImageForScan(file, { maxDim: 1200, quietZonePx: 32, invert: true });
    if (invertedFile !== file) {
      try {
        return [await scanFileWithHtml5(invertedFile)];
      } catch { }
    }

    // Pass 4: Centered 65% crop rescue for screenshots with wide whitespace/UI chrome
    await yieldToMain();
    const centerCropFile = await normalizeImageForScan(file, {
      maxDim: 1200,
      quietZonePx: 32,
      cropRect: { x: 0.175, y: 0.175, width: 0.65, height: 0.65 }
    });
    if (centerCropFile !== file) {
      const nativeCenter = await tryDetectNativeOnFile(centerCropFile);
      if (nativeCenter.length > 0) return nativeCenter;
      return [await scanFileWithHtml5(centerCropFile)];
    }

    throw new Error('Could not decode image locally');
  };

  const decodeSingleFile = useCallback(
    async (
      file: File,
      options?: {
        cropRect?: ScanCropRect;
        rotateDeg?: 0 | 90 | 180 | 270;
        invert?: boolean;
        allowServerFallback?: boolean;
      }
    ): Promise<{ matches: DetectedCode[]; usedServer: boolean }> => {
      const isPdf = isPdfDocumentFile(file);
      if (isPdf) {
        setIsDeepScanning(true);
        setDeepScanStep(t('scanner.searchingPdf'));
        try {
          if (!options?.allowServerFallback) {
            try {
              const { renderPdfPagesToImageFiles } = await import('./pdfScanner');
              const pageFiles = await renderPdfPagesToImageFiles(file, {
                maxPages: 5,
                renderScale: 2.5,
                maxEdgePx: 2800
              });
              const localMatches: DetectedCode[] = [];
              const seen = new Set<string>();
              for (let pageIdx = 0; pageIdx < pageFiles.length; pageIdx++) {
                const pageNum = pageIdx + 1;
                try {
                  const pageMatches = await scanWithFallback(pageFiles[pageIdx]);
                  for (const match of pageMatches) {
                    const key = `${pageNum}::${match.format || 'QR_CODE'}::${match.rawValue}`;
                    if (!seen.has(key)) {
                      seen.add(key);
                      localMatches.push({ ...match, page: pageNum });
                    }
                  }
                } catch {
                  // Individual pages without readable codes continue to the next page
                }
              }
              if (localMatches.length > 0) {
                return { matches: localMatches, usedServer: false };
              }
            } catch {
              // Fall through to local-only confirmation or backend deep scan
            }

            if (localOnly) {
              throw new Error('scanner.pdfRequiresServer');
            }
          }

          const matches = await scanQRImageDetailedBackend(file);
          return { matches, usedServer: true };
        } finally {
          setIsDeepScanning(false);
        }
      }

      const effectiveFile = await prepareImageForScanning(file, 1440);
      try {
        if (!options?.allowServerFallback) {
          const matches = await scanWithFallback(effectiveFile, {
            cropRect: options?.cropRect,
            rotateDeg: options?.rotateDeg,
            invert: options?.invert
          });
          return { matches, usedServer: false };
        }
      } catch {
        // Fall through to backend deep scan if allowed
      }

      const canCallServer = Boolean(options?.allowServerFallback || !localOnly);
      if (!canCallServer) {
        throw new Error(t('scanner.noQrFound'));
      }

      setIsDeepScanning(true);
      setDeepScanStep(t('scanner.deepScanStepContrast'));
      const stepTimer = setTimeout(() => {
        setDeepScanStep(t('scanner.deepScanStepNeural'));
      }, 1200);

      try {
        const hasTransforms = Boolean(options?.cropRect || options?.rotateDeg || options?.invert);
        const backendTarget = hasTransforms
          ? await normalizeImageForScan(effectiveFile, {
              maxDim: 1200,
              quietZonePx: 32,
              cropRect: options?.cropRect,
              rotateDeg: options?.rotateDeg,
              invert: Boolean(options?.invert)
            })
          : effectiveFile;
        const matches = await scanQRImageDetailedBackend(backendTarget);
        return { matches, usedServer: true };
      } finally {
        clearTimeout(stepTimer);
        setIsDeepScanning(false);
      }
    },
    [localOnly, t]
  );

  const probePreviewDimensions = useCallback((previewUrl: string, filename: string) => {
    if (typeof Image === 'undefined' || !previewUrl || previewUrl === 'pdf-preview') return;
    try {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (w > 0 && h > 0) {
          setPreviewMeta((prev) =>
            prev && prev.filename === filename && prev.source === 'file'
              ? { ...prev, dimensions: `${w} × ${h} px` }
              : prev
          );
        }
      };
      img.src = previewUrl;
    } catch { }
  }, []);

  const processImageFile = useCallback(
    async (
      file: File,
      options?: {
        cropRect?: ScanCropRect;
        rotateDeg?: 0 | 90 | 180 | 270;
        invert?: boolean;
        allowServerFallback?: boolean;
      }
    ) => {
      if (isProcessingImage || isDeepScanning) return;
      if (!isSupportedScanFile(file)) {
        setError(t('scanner.invalidImageFile'));
        return;
      }

      if (!options?.cropRect && !options?.rotateDeg && !options?.invert && !options?.allowServerFallback) {
        const isPdf = isPdfDocumentFile(file);
        const nextPreview = isPdf ? 'pdf-preview' : URL.createObjectURL(file);
        setUploadedImagePreview((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return nextPreview;
        });
        setPreviewMeta({
          filename: file.name,
          dimensions: isPdf ? 'PDF' : undefined,
          source: 'file'
        });
        if (!isPdf) {
          probePreviewDimensions(nextPreview, file.name);
        }
      }
      setFailedFile(file);
      setIsCropping(false);
      setIsProcessingImage(true);
      setError(null);

      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try {
        const { matches, usedServer } = await decodeSingleFile(file, options);
        const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        setDecodeDurationMs(Math.max(1, Math.round(t1 - t0)));
        setDecodeSource(usedServer ? 'server' : 'local');
        handleScanSuccess(matches);
      } catch (err: any) {
        const errMsg = err?.message || '';
        if (errMsg === 'scanner.pdfRequiresServer') {
          setError('scanner.pdfRequiresServer');
        } else if (errMsg.includes('exceeds') || errMsg.includes('timed out') || errMsg.includes('Password')) {
          setError(errMsg);
        } else {
          setError(t('scanner.noQrFound'));
        }
      } finally {
        setIsProcessingImage(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [decodeSingleFile, handleScanSuccess, isDeepScanning, isProcessingImage, probePreviewDimensions, t]
  );

  const processFileBatch = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter(isSupportedScanFile).slice(0, MAX_BATCH_FILES);
      if (files.length === 0) {
        setError(t('scanner.invalidImageFile'));
        return;
      }
      if (files.length === 1) {
        await processImageFile(files[0]);
        return;
      }
      if (isProcessingImage || isDeepScanning) return;

      setIsProcessingImage(true);
      setError(null);
      const firstIsPdf = isPdfDocumentFile(files[0]);
      const nextPreview = firstIsPdf ? 'pdf-preview' : URL.createObjectURL(files[0]);
      setUploadedImagePreview((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return nextPreview;
      });
      setPreviewMeta({
        filename: files[0].name,
        dimensions: firstIsPdf ? 'PDF' : undefined,
        source: 'file'
      });

      let decodedCount = 0;
      let lastMatches: DetectedCode[] | null = null;
      let lastUsedServer = false;
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try {
        for (const f of files) {
          try {
            const { matches, usedServer } = await decodeSingleFile(f);
            if (matches.length > 0) {
              decodedCount++;
              lastMatches = matches;
              lastUsedServer = usedServer;
              for (const m of matches) {
                saveToHistory(parseQRContent(m.rawValue, m.format));
              }
            }
          } catch {
            // Continue processing remaining files in batch
          }
        }
        if (lastMatches && lastMatches.length > 0) {
          const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
          setDecodeDurationMs(Math.max(1, Math.round(t1 - t0)));
          setDecodeSource(lastUsedServer ? 'server' : 'local');
          handleScanSuccess(lastMatches, true);
          showToast(
            t('scanner.batchFilesProcessed')
              .replace('{count}', String(decodedCount))
              .replace('{total}', String(files.length))
          );
        } else {
          setError(t('scanner.noQrFound'));
        }
      } finally {
        setIsProcessingImage(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [decodeSingleFile, handleScanSuccess, isDeepScanning, isProcessingImage, processImageFile, saveToHistory, showToast, t]
  );

  const processFileBatchRef = useRef(processFileBatch);
  processFileBatchRef.current = processFileBatch;

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      processFileBatch(files);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imageType = item.types.find((type) => type.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const file = new File([blob], 'clipboard_pasted.png', { type: imageType });
            processImageFile(file);
            showToast(t('scanner.toasts.pastedClipboard'));
            return;
          }
        }
      }
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = (await navigator.clipboard.readText())?.trim();
        if (text) {
          handleScanSuccess(text, true, 'QR_CODE');
          showToast(t('scanner.toasts.pastedTextToast'));
          return;
        }
      }
      showToast(t('scanner.toasts.ctrlVTip'));
    } catch {
      showToast(t('scanner.toasts.ctrlVTip'));
    }
  };

  const loadSampleQR = (type: 'url' | 'whatsapp' | 'wifi' | 'vcard' | 'ean13') => {
    let sample = '';
    let format = 'QR_CODE';
    let filename = 'sample-website.svg';
    let dimensions = '1024 × 1024 px';
    let isBarcode = false;

    if (type === 'url') {
      sample = 'https://generatecustomqr.com/how-to-use';
      filename = 'sample-website.svg';
    } else if (type === 'whatsapp') {
      sample = 'https://wa.me/15551234567?text=Hello%20from%20GenerateCustomQR';
      filename = 'sample-whatsapp.svg';
    } else if (type === 'wifi') {
      sample = 'WIFI:S:StudioGuest_5G;T:WPA;P:vector-grid-2026;H:false;;';
      filename = 'sample-wifi.svg';
    } else if (type === 'vcard') {
      sample = 'BEGIN:VCARD\nVERSION:3.0\nFN:Mina Keller\nTEL:+1-555-0199\nEMAIL:mina@example.com\nORG:Vector Print Lab\nTITLE:Production Lead\nURL:https://generatecustomqr.com\nEND:VCARD';
      filename = 'sample-vcard.svg';
    } else if (type === 'ean13') {
      sample = '4006381333931';
      format = 'EAN_13';
      filename = 'sample-ean13.svg';
      dimensions = '960 × 480 px';
      isBarcode = true;
    }

    stopCamera();
    setCameraRequested(false);
    setActiveTab('file');
    setUploadedImagePreview((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    let sampleSvg: string | undefined;
    try {
      sampleSvg = isBarcode ? generateSampleEan13Svg(sample) : generateLocalQRSvg(sample);
    } catch {
      sampleSvg = undefined;
    }
    setPreviewMeta({
      filename,
      dimensions,
      source: 'sample',
      isBarcode,
      sampleSvg
    });
    setDecodeDurationMs(isBarcode ? 8 : 11);
    setDecodeSource('sample');
    handleScanSuccess(sample, true, format);
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image') !== -1 || items[i].type === 'application/pdf') {
            const file = items[i].getAsFile();
            if (file) {
              handleTabChange('file');
              showToast(t('scanner.toasts.pastedClipboard'));
              processFileBatchRef.current([file]);
              return;
            }
          }
        }
      }

      const pastedText = e.clipboardData?.getData('text/plain')?.trim();
      if (pastedText && activeTabRef.current === 'file') {
        handleScanSuccess(pastedText, true, 'QR_CODE');
        showToast(t('scanner.toasts.pastedTextToast'));
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleScanSuccess, handleTabChange, showToast, t]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (inEditable) return;

      if (e.key === 'Escape') {
        if (isCroppingRef.current) {
          setIsCropping(false);
        } else if (showHistoryRef.current) {
          setShowHistory(false);
        } else if (scanResultRef.current) {
          setScanResult(null);
          setParsedData(null);
          setDetectedMatches([]);
          setFailedFile(null);
          setError(null);
          setPreviewMeta(null);
          setDecodeDurationMs(null);
          setDecodeSource(null);
          setUploadedImagePreview((prev) => {
            if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
            return null;
          });
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === ' ' && isScanningRef.current && target?.tagName !== 'BUTTON' && target?.tagName !== 'A') {
        e.preventDefault();
        toggleFreezeFrame();
      } else if (e.key.toLowerCase() === 'c' && scanResultRef.current) {
        e.preventDefault();
        navigator.clipboard?.writeText?.(scanResultRef.current).catch(() => {});
        setCopiedInline(true);
        setTimeout(() => setCopiedInline(false), 1500);
        showToast(t('studio.buttons.copied'));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFrameFrozen, showToast, t]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) processFileBatch(files);
  };

  const resetScanner = () => {
    setScanResult(null);
    setParsedData(null);
    setDetectedMatches([]);
    setActiveMatchIndex(0);
    setFailedFile(null);
    setIsCropping(false);
    setResolvedUrlInfo(null);
    setResolveUrlError(null);
    setError(null);
    setShowPassword(false);
    setShowOtpSecret(false);
    setShowRawJson(false);
    setCopiedInline(false);
    setPreviewMeta(null);
    setDecodeDurationMs(null);
    setDecodeSource(null);
    if (uploadedImagePreview) {
      if (uploadedImagePreview.startsWith('blob:')) URL.revokeObjectURL(uploadedImagePreview);
      setUploadedImagePreview(null);
    }
    setIsProcessingImage(false);
  };

  const handleCheckShortenerDestination = async () => {
    if (!parsedData?.url || isResolvingUrl) return;
    try {
      setIsResolvingUrl(true);
      setResolveUrlError(null);
      const res = await resolveShortUrlBackend(parsedData.url);
      setResolvedUrlInfo({
        finalUrl: res.finalUrl,
        safety: evaluateURLSafety(res.finalUrl)
      });
    } catch (err: any) {
      setResolveUrlError(err?.message || t('scanner.destinationError'));
    } finally {
      setIsResolvingUrl(false);
    }
  };

  const copyToClipboard = (text?: string, label?: string, markInline = false) => {
    const target = text || scanResult;
    if (!target) return;
    navigator.clipboard?.writeText?.(target).catch(() => { });
    if (markInline) {
      setCopiedInline(true);
      setTimeout(() => setCopiedInline(false), 1500);
    }
    showToast(label || t('studio.buttons.copied'));
  };

  const handleShareResult = async () => {
    if (!scanResult || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: parsedData?.title || t('scanner.decodedResult'),
        text: scanResult,
        url: parsedData?.url || undefined
      });
    } catch { }
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportHistoryCsv = () => {
    if (scanHistory.length === 0) return;
    const csv = serializeHistoryToCsv(scanHistory);
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `scan_history_${Date.now()}.csv`);
    showToast(t('scanner.toasts.csvExported'));
  };

  const exportHistoryTxt = () => {
    if (scanHistory.length === 0) return;
    const txt = serializeHistoryToTxt(scanHistory);
    downloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `scan_history_${Date.now()}.txt`);
    showToast(t('scanner.toasts.txtDownloaded'));
  };

  const filteredHistory = historySearch.trim()
    ? scanHistory.filter((item) => {
        const q = historySearch.trim().toLowerCase();
        return (
          item.raw.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q)
        );
      })
    : scanHistory;

  const downloadCleanQRImage = async () => {
    if (!scanResult) return;
    try {
      setIsGeneratingDownloadQR(true);
      try {
        const localBlob = await generateLocalQRPngBlob(scanResult, 1024);
        downloadBlob(localBlob, `scanned_qr_${Date.now()}.png`);
        showToast(t('scanner.toasts.pngDownloaded'));
        return;
      } catch { }

      const res = await fetch(`${API_BASE}/api/generator/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: scanResult,
          box_size: 10,
          target_size: 1024,
          dots_style: 'square',
          eye_frame_shape: 'Square',
          eyeball_shape: 'Square',
          dots_color: '#000000',
          bg_color: '#ffffff'
        }),
        signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(15000) : undefined
      });
      if (!res.ok) throw new Error('Could not generate QR image');
      const blob = await res.blob();
      downloadBlob(blob, `scanned_qr_${Date.now()}.png`);
      showToast(t('scanner.toasts.pngDownloaded'));
    } catch {
      showToast(t('scanner.toasts.pngDownloadFailed'));
    } finally {
      setIsGeneratingDownloadQR(false);
    }
  };

  const downloadSvgQR = async () => {
    if (!scanResult) return;
    try {
      try {
        const svgMarkup = generateLocalQRSvg(scanResult);
        const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
        downloadBlob(svgBlob, `scanned_qr_vector_${Date.now()}.svg`);
        showToast(t('scanner.toasts.svgDownloaded'));
        return;
      } catch { }

      const res = await fetch(`${API_BASE}/api/generator/generate/svg`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: scanResult,
          dots_style: 'square',
          dots_color: '#000000',
          bg_color: '#ffffff'
        }),
        signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(15000) : undefined
      });
      if (!res.ok) throw new Error('SVG generation failed');
      const blob = await res.blob();
      downloadBlob(blob, `scanned_qr_vector_${Date.now()}.svg`);
      showToast(t('scanner.toasts.svgDownloaded'));
    } catch {
      showToast(t('scanner.toasts.svgDownloadFailed'));
    }
  };

  const downloadVCardFile = () => {
    if (!scanResult) return;
    const vcardContent = scanResult.startsWith('BEGIN:VCARD') ? scanResult : serializeToVCard(parsedData?.vcard);
    const blob = new Blob([vcardContent], { type: 'text/vcard;charset=utf-8' });
    downloadBlob(blob, `${parsedData?.vcard?.name?.replace(/\s+/g, '_') || 'contact'}.vcf`);
    showToast(t('scanner.toasts.vcfDownloaded'));
  };

  const downloadIcsFile = () => {
    if (!scanResult) return;
    const blob = new Blob([scanResult], { type: 'text/calendar;charset=utf-8' });
    downloadBlob(blob, `${parsedData?.event?.summary?.replace(/\s+/g, '_') || 'event'}.ics`);
    showToast(t('scanner.toasts.icsDownloaded'));
  };

  const getStudioUrl = () => {
    if (!scanResult) return getCreatorUrl(null, locale);
    const studioPayload =
      parsedData?.type === 'vcard' && scanResult.trim().toUpperCase().startsWith('MECARD:')
        ? serializeToVCard(parsedData.vcard)
        : scanResult;
    return getCreatorUrl(studioPayload, locale, parsedData?.type, parsedData?.payment?.scheme);
  };

  const hasDedicatedPrimaryAction = Boolean(
    parsedData &&
    (parsedData.type === 'url' ||
      parsedData.type === 'whatsapp' ||
      (parsedData.type === 'wifi' && parsedData.wifi?.password) ||
      parsedData.type === 'vcard' ||
      parsedData.type === 'event' ||
      parsedData.type === 'email' ||
      parsedData.type === 'phone' ||
      parsedData.type === 'geo' ||
      parsedData.type === 'payment' ||
      parsedData.type === 'barcode')
  );

  const safePaymentHref =
    parsedData?.type === 'payment' &&
    scanResult &&
    /^(upi:\/\/pay|bitcoin:|ethereum:)/i.test(scanResult)
      ? scanResult
      : undefined;

  const handleTabKeyDown = (e: React.KeyboardEvent, tab: 'file' | 'camera') => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = tab === 'file' ? 'camera' : 'file';
      handleTabChange(next);
      if (next === 'file') uploadTabRef.current?.focus();
      else cameraTabRef.current?.focus();
    }
  };

  return {
    t,
    locale,
    activeTab,
    isScanning,
    scanResult,
    parsedData,
    detectedMatches,
    activeMatchIndex,
    failedFile,
    error,
    setError,
    copiedInline,
    toastMessage,
    localOnly,
    toggleLocalOnly,
    cameraRequested,
    setCameraRequested,
    inspectorTab,
    setInspectorTab,
    showHistory,
    setShowHistory,
    previewMeta,
    decodeDurationMs,
    decodeSource,
    scanHistory,
    historySearch,
    setHistorySearch,
    uploadedImagePreview,
    isProcessingImage,
    deepScanStep,
    canNativeShare,
    isDeepScanning,
    showPassword,
    setShowPassword,
    showOtpSecret,
    setShowOtpSecret,
    showRawJson,
    setShowRawJson,
    isDragging,
    isCropping,
    setIsCropping,
    isResolvingUrl,
    resolvedUrlInfo,
    resolveUrlError,
    availableCameras,
    selectedCameraId,
    setSelectedCameraId,
    torchOn,
    hasTorch,
    hasZoom,
    currentZoom,
    zoomRange,
    permissionBrowserTab,
    setPermissionBrowserTab,
    cameraBatchMode,
    setCameraBatchMode,
    batchScannedCount,
    isFrameFrozen,
    isGeneratingDownloadQR,
    readerElementId,
    fileInputRef,
    dropZoneRef,
    uploadTabRef,
    cameraTabRef,
    stopCamera,
    handleTabChange,
    clearHistory,
    deleteHistoryItem,
    restoreFromHistory,
    selectDetectedMatch,
    startCamera,
    switchCamera,
    toggleTorch,
    toggleZoom,
    toggleFreezeFrame,
    handleDeepScanCameraFrame,
    processImageFile,
    processFileBatch,
    handleFileUpload,
    handlePasteClipboard,
    loadSampleQR,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    resetScanner,
    handleCheckShortenerDestination,
    copyToClipboard,
    handleShareResult,
    exportHistoryCsv,
    exportHistoryTxt,
    filteredHistory,
    downloadCleanQRImage,
    downloadSvgQR,
    downloadVCardFile,
    downloadIcsFile,
    getStudioUrl,
    hasDedicatedPrimaryAction,
    safePaymentHref,
    handleTabKeyDown,
    getHistoryItemTitle,
  };
}

export type QRScannerEngine = ReturnType<typeof useQRScannerEngine>;
