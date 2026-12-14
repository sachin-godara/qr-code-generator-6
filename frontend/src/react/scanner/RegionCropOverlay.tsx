import React, { useEffect, useRef, useState } from 'react';
import { Crop, RotateCw, SunMoon, X } from 'lucide-react';
import { renderRotatedPreviewUrl, type ScanCropRect } from './scannerUtils';
import { useTranslation } from '../../i18n/useTranslation';

export interface CropConfirmPayload {
  rect: ScanCropRect;
  rotateDeg: 0 | 90 | 180 | 270;
  invert: boolean;
}

interface RegionCropOverlayProps {
  imageUrl: string;
  onConfirmCrop: (payload: CropConfirmPayload) => void;
  onCancel: () => void;
}

const DEFAULT_RECT: ScanCropRect = {
  x: 0.15,
  y: 0.15,
  width: 0.7,
  height: 0.7,
};

export default function RegionCropOverlay({
  imageUrl,
  onConfirmCrop,
  onCancel,
}: RegionCropOverlayProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<ScanCropRect>(DEFAULT_RECT);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(0);
  const [invertColors, setInvertColors] = useState(false);
  const [displayUrl, setDisplayUrl] = useState(imageUrl);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let active = true;
    let generatedUrl: string | null = null;

    if (rotateDeg === 0) {
      setDisplayUrl(imageUrl);
      return;
    }

    renderRotatedPreviewUrl(imageUrl, rotateDeg).then((nextUrl) => {
      if (!active) {
        if (nextUrl !== imageUrl && nextUrl.startsWith('blob:')) {
          URL.revokeObjectURL(nextUrl);
        }
        return;
      }
      if (nextUrl !== imageUrl && nextUrl.startsWith('blob:')) {
        generatedUrl = nextUrl;
      }
      setDisplayUrl(nextUrl);
    });

    return () => {
      active = false;
      if (generatedUrl) {
        URL.revokeObjectURL(generatedUrl);
      }
    };
  }, [imageUrl, rotateDeg]);

  const getNormalizedCoords = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return null;
    const bounds = el.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const x = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pos = getNormalizedCoords(e.clientX, e.clientY);
    if (!pos) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStartRef.current = pos;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const pos = getNormalizedCoords(e.clientX, e.clientY);
    if (!pos) return;

    const minX = Math.min(start.x, pos.x);
    const minY = Math.min(start.y, pos.y);
    const width = Math.abs(pos.x - start.x);
    const height = Math.abs(pos.y - start.y);

    if (width >= 0.04 && height >= 0.04) {
      setRect({ x: minX, y: minY, width, height });
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const cycleRotation = () => {
    setRotateDeg((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
    setRect(DEFAULT_RECT);
  };

  return (
    <div className="w-full flex flex-col items-center">
      <p className="text-xs text-on-surface-variant mb-3">
        {t('scanner.cropInstructions')}
      </p>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative inline-block max-w-full max-h-[320px] border border-outline-variant rounded-md overflow-hidden bg-surface-container-lowest select-none touch-none cursor-crosshair"
      >
        <img
          src={displayUrl}
          alt={t('scanner.aria.uploadedAttempt')}
          width={320}
          height={320}
          draggable={false}
          className={`block w-auto h-auto max-w-full max-h-[320px] object-contain pointer-events-none ${invertColors ? 'invert' : ''}`}
        />
        <div
          aria-hidden="true"
          style={{
            left: `${rect.x * 100}%`,
            top: `${rect.y * 100}%`,
            width: `${rect.width * 100}%`,
            height: `${rect.height * 100}%`,
            boxShadow: '0 0 0 9999px rgba(9, 9, 11, 0.45)',
          }}
          className="absolute border border-[#111111] ring-1 ring-white/80 pointer-events-none"
        >
          <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[#111111]" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[#111111]" />
          <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[#111111]" />
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[#111111]" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={cycleRotation}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface-container-lowest text-on-surface rounded-sm border border-outline-variant text-xs font-medium hover:bg-surface-container cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <RotateCw size={13} strokeWidth={1.75} aria-hidden="true" />
          <span>{t('scanner.rotate90')}</span>
        </button>

        <button
          type="button"
          aria-pressed={invertColors}
          onClick={() => setInvertColors((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            invertColors
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container'
          }`}
        >
          <SunMoon size={13} strokeWidth={1.75} aria-hidden="true" />
          <span>{t('scanner.invertColors')}</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onConfirmCrop({ rect, rotateDeg, invert: invertColors })}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-md border border-primary text-[13px] font-medium hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <Crop size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>{t('scanner.scanSelection')}</span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface-container-lowest text-on-surface rounded-md border border-outline-variant text-[13px] font-medium hover:bg-surface-container cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <X size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>{t('scanner.cancelCrop')}</span>
        </button>
      </div>
    </div>
  );
}
