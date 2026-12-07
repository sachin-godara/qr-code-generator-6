import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  Lock,
  Image as ImageIcon,
  Copy,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Loader2,
  Wifi,
  User,
  Mail,
  Phone,
  MessageSquare,
  MapPin,
  Check,
  ArrowRight,
  History,
  Trash2,
  Zap,
  ZapOff,
  ShieldCheck,
  Eye,
  EyeOff,
  Calendar,
  FileText,
  ScanLine,
  SwitchCamera,
  AlertTriangle,
  UploadCloud,
  Clipboard,
  Share2,
  ChevronDown,
  X,
  Play,
  Square,
  ZoomIn,
  Crop,
  Key,
  CreditCard,
  Pause,
  Search,
  Download
} from 'lucide-react';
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
  generateLocalQRPngBlob
} from './scannerUtils';
import RegionCropOverlay from './RegionCropOverlay';
import { TranslationProvider, useTranslation } from '../../i18n/useTranslation';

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
  detectBarcodeNative
};

const STORAGE_KEY = 'genqr_scan_history_v1';
const TAB_PREF_KEY = 'genqr_scanner_tab';
const LOCAL_ONLY_PREF_KEY = 'genqr_scanner_local_only';
const MAX_HISTORY_ITEMS = 50;
const MAX_BATCH_FILES = 10;

function isPdfDocumentFile(file?: File | null): boolean {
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

function getSupportedFormatsForHtml5(): Html5QrcodeSupportedFormats[] {
  const enumValues = Object.values(Html5QrcodeSupportedFormats || {}).filter(
    (v): v is Html5QrcodeSupportedFormats => typeof v === 'number'
  );
  return enumValues.length > 0 ? enumValues : [Html5QrcodeSupportedFormats.QR_CODE];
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

function QRScannerAppContent() {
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
  const [showHistory, setShowHistory] = useState(false);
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

  const scannerRef = useRef<Html5Qrcode | null>(null);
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
      setUploadedImagePreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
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

  const restoreFromHistory = (item: ScanHistoryItem) => {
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
    setShowHistory(false);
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

  const handleScanSuccess = useCallback(
    (decodedInput: string | DetectedCode[], isSample = false, detectedFormat?: string) => {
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
    [saveToHistory, showToast, stopCamera, t]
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

        if (!scannerRef.current) {
          scannerRef.current = new Html5Qrcode(readerElementId, {
            formatsToSupport: getSupportedFormatsForHtml5(),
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
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      hardStopMediaTracks();
    };
  }, []);

  const ensureHtml5Scanner = () => {
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode(readerElementId, {
        formatsToSupport: getSupportedFormatsForHtml5(),
        verbose: false,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true
        }
      });
    }
    return scannerRef.current;
  };

  const scanFileWithHtml5 = async (targetFile: File): Promise<DetectedCode> => {
    const scanner = ensureHtml5Scanner() as any;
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
        await stopCamera();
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

      const backendMatches = await scanQRImageDetailedBackend(frameFile);
      await stopCamera();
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
    try {
      return [await scanFileWithHtml5(file)];
    } catch { }

    // Pass 2: White alpha-composited + 32px synthetic quiet zone
    const paddedFile = await normalizeImageForScan(file, { maxDim: 1200, quietZonePx: 32 });
    if (paddedFile !== file) {
      const nativePadded = await tryDetectNativeOnFile(paddedFile);
      if (nativePadded.length > 0) return nativePadded;
      try {
        return [await scanFileWithHtml5(paddedFile)];
      } catch { }
    }

    // Pass 3: Inverted (dark-mode QR) + white composite + quiet zone
    const invertedFile = await normalizeImageForScan(file, { maxDim: 1200, quietZonePx: 32, invert: true });
    if (invertedFile !== file) {
      try {
        return [await scanFileWithHtml5(invertedFile)];
      } catch { }
    }

    // Pass 4: Centered 65% crop rescue for screenshots with wide whitespace/UI chrome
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
    ): Promise<DetectedCode[]> => {
      const isPdf = isPdfDocumentFile(file);
      if (isPdf) {
        if (localOnly && !options?.allowServerFallback) {
          throw new Error('scanner.pdfRequiresServer');
        }
        setIsDeepScanning(true);
        setDeepScanStep(t('scanner.searchingPdf'));
        try {
          return await scanQRImageDetailedBackend(file);
        } finally {
          setIsDeepScanning(false);
        }
      }

      const effectiveFile = await prepareImageForScanning(file, 1440);
      try {
        if (!options?.allowServerFallback) {
          return await scanWithFallback(effectiveFile, {
            cropRect: options?.cropRect,
            rotateDeg: options?.rotateDeg,
            invert: options?.invert
          });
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
        return await scanQRImageDetailedBackend(backendTarget);
      } finally {
        clearTimeout(stepTimer);
        setIsDeepScanning(false);
      }
    },
    [localOnly, t]
  );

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
        setUploadedImagePreview((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return isPdfDocumentFile(file) ? 'pdf-preview' : URL.createObjectURL(file);
        });
      }
      setFailedFile(file);
      setIsCropping(false);
      setIsProcessingImage(true);
      setError(null);

      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

      try {
        const matches = await decodeSingleFile(file, options);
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
    [decodeSingleFile, handleScanSuccess, isDeepScanning, isProcessingImage, t]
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
      setUploadedImagePreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return isPdfDocumentFile(files[0]) ? 'pdf-preview' : URL.createObjectURL(files[0]);
      });

      let decodedCount = 0;
      let lastMatches: DetectedCode[] | null = null;
      try {
        for (const f of files) {
          try {
            const matches = await decodeSingleFile(f);
            if (matches.length > 0) {
              decodedCount++;
              lastMatches = matches;
              for (const m of matches) {
                saveToHistory(parseQRContent(m.rawValue, m.format));
              }
            }
          } catch {
            // Continue processing remaining files in batch
          }
        }
        if (lastMatches && lastMatches.length > 0) {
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

  const loadSampleQR = (type: 'url' | 'whatsapp' | 'wifi' | 'vcard') => {
    let sample = '';
    if (type === 'url') sample = 'https://generatecustomqr.com/how-to-use';
    else if (type === 'whatsapp') sample = 'https://wa.me/15551234567?text=Hello%20from%20GenerateCustomQR';
    else if (type === 'wifi') sample = 'WIFI:S:StudioGuest_5G;T:WPA;P:vector-grid-2026;H:false;;';
    else if (type === 'vcard') {
      sample = 'BEGIN:VCARD\nVERSION:3.0\nFN:Mina Keller\nTEL:+1-555-0199\nEMAIL:mina@example.com\nORG:Vector Print Lab\nTITLE:Production Lead\nURL:https://generatecustomqr.com\nEND:VCARD';
    }

    handleScanSuccess(sample, true);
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
        {showHistory && (
          <div id="scan-history-drawer" className="border-b border-outline-variant bg-surface-bright px-4 sm:px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                {t('scanner.recentDecodes')}
                {scanHistory.length > 0 && ` · ${scanHistory.length}`}
              </span>

              <div className="flex flex-wrap items-center gap-3">
                {scanHistory.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={exportHistoryCsv}
                      className="inline-flex items-center gap-1 text-xs font-medium text-on-surface hover:underline cursor-pointer"
                    >
                      <Download size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>{t('scanner.exportCsv')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportHistoryTxt}
                      className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-on-surface hover:underline cursor-pointer"
                    >
                      <span>{t('scanner.exportTxt')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                    >
                      <Trash2 size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>{t('scanner.clearAll')}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  aria-label={t('scanner.closeHistory')}
                  title={t('scanner.closeHistory')}
                  className="p-1 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {scanHistory.length > 3 && (
              <div className="relative mb-2.5">
                <Search
                  size={13}
                  strokeWidth={1.75}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder={t('scanner.searchHistoryPlaceholder')}
                  aria-label={t('scanner.searchHistoryPlaceholder')}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-container-lowest border border-outline-variant rounded-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                />
              </div>
            )}

            {scanHistory.length === 0 ? (
              <p className="py-4 text-center text-xs text-on-surface-variant">
                {t('scanner.noHistory')}
              </p>
            ) : filteredHistory.length === 0 ? (
              <p className="py-4 text-center text-xs text-on-surface-variant">
                {t('scanner.noMatchingHistory')}
              </p>
            ) : (
              <ul className="bg-surface-container-lowest border border-outline-variant rounded-md divide-y divide-outline-variant max-h-60 overflow-y-auto custom-scrollbar">
                {filteredHistory.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-surface-bright transition-colors">
                    <button
                      type="button"
                      onClick={() => restoreFromHistory(item)}
                      title={t('scanner.aria.restoreItemAria')}
                      className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] rounded-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant shrink-0">
                          {getHistoryTagLabel(item.type, item.format, item.isJson)}
                        </span>
                        <span className="text-xs font-medium text-on-surface truncate">
                          {getHistoryItemTitle(item, t)}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-on-surface-variant truncate mt-0.5">
                        {item.raw}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(item.raw, t('scanner.toasts.itemCopiedFromHistory'))}
                        title={t('scanner.aria.copyItemAria')}
                        aria-label={t('scanner.aria.copyItemAria')}
                        className="p-1.5 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        <Copy size={13} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHistoryItem(item.id)}
                        title={t('scanner.aria.deleteItemAria')}
                        aria-label={t('scanner.aria.deleteItemAria')}
                        className="p-1.5 rounded-sm text-on-surface-variant hover:text-red-700 hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        <Trash2 size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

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
              {/* Panel 1: Upload Dropzone */}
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

              {/* Panel 2: Camera Viewfinder */}
              <div
                role="tabpanel"
                id="panel-camera"
                aria-labelledby="tab-camera"
                hidden={activeTab !== 'camera'}
              >
                <div className="relative bg-primary text-on-primary rounded-lg overflow-hidden">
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
                      ) : (
                        <div className="max-w-sm flex flex-col items-center">
                          <Camera size={26} strokeWidth={1.6} className="text-white mb-3" aria-hidden="true" />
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
                              onClick={() => handleTabChange('file')}
                              className="inline-flex items-center gap-2 px-4 py-2 border border-white/25 text-zinc-200 rounded-md text-[13px] font-medium hover:bg-white/10 cursor-pointer"
                            >
                              <span>{t('scanner.uploadFile')}</span>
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
            </>
          )}

          {/* CLEAN DECODED RESULT PANEL */}
          {scanResult && parsedData && (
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
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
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
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.openLink')}</span>
                  </a>
                )}

                {parsedData.type === 'wifi' && parsedData.wifi?.password && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(parsedData.wifi?.password, t('scanner.results.wifiCopied'))}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.connectWifi')}</span>
                  </button>
                )}

                {parsedData.type === 'vcard' && (
                  <button
                    type="button"
                    onClick={downloadVCardFile}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <User size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.saveVCard')}</span>
                  </button>
                )}

                {parsedData.type === 'event' && (
                  <button
                    type="button"
                    onClick={downloadIcsFile}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <Calendar size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.downloads.addCalendar')}</span>
                  </button>
                )}

                {parsedData.type === 'email' && (
                  <a
                    href={`mailto:${parsedData.email?.to}${parsedData.email?.subject ? `?subject=${encodeURIComponent(parsedData.email.subject)}` : ''}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <Mail size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.sendEmail')}</span>
                  </a>
                )}

                {parsedData.type === 'phone' && (
                  <a
                    href={`tel:${parsedData.phone?.number}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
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
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.openMap')}</span>
                  </a>
                )}

                {parsedData.type === 'payment' && safePaymentHref && (
                  <a
                    href={safePaymentHref}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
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
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{t('scanner.searchProduct')}</span>
                  </a>
                )}

                <button
                  id="copy-btn"
                  type="button"
                  onClick={() => copyToClipboard(scanResult, undefined, true)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 ${hasDedicatedPrimaryAction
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
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-surface-container-lowest text-on-surface rounded-md border border-outline-variant text-[13px] font-medium hover:bg-surface-bright hover:border-zinc-400 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
                  >
                    <Share2 size={14} strokeWidth={1.75} className="text-on-surface-variant" aria-hidden="true" />
                    <span>{t('scanner.share')}</span>
                  </button>
                )}
              </div>
            </div>
          )}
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

export default function QRScannerApp({ locale = 'en' }: { locale?: string }) {
  return (
    <TranslationProvider locale={locale}>
      <QRScannerAppContent />
    </TranslationProvider>
  );
}
