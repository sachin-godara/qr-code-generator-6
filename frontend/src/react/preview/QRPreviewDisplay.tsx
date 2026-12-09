import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQRStore } from "@/store/useQRStore";
import {
  ANIMATION_SPEED_MS,
  prepareAnimationCache,
  renderAnimatedFrameFromCache,
  renderQRToCanvas,
  resolveClientCanvasConfig,
  type AnimatedRendererCache,
} from "@/engines/clientQR";

interface QRPreviewDisplayProps {
  imageUrl?: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  isPaused?: boolean;
  width?: number;
  height?: number;
  fetchPriority?: "high" | "low" | "auto";
}

function isHostHidden(el: HTMLElement | null): boolean {
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    return true;
  }
  if (el && typeof (el as HTMLElement & { checkVisibility?: () => boolean }).checkVisibility === "function") {
    return !(el as HTMLElement & { checkVisibility: () => boolean }).checkVisibility();
  }
  let cur: HTMLElement | null = el?.parentElement ?? null;
  while (cur && cur !== document.documentElement) {
    if (typeof getComputedStyle === "function" && getComputedStyle(cur).display === "none") {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

export function QRPreviewDisplay({
  imageUrl,
  alt,
  className = "",
  style,
  isPaused = false,
  width = 360,
  height = 360,
  fetchPriority,
}: QRPreviewDisplayProps) {
  const settings = useQRStore((s) => s.settings);
  const animStyle = settings.animation_style || "none";
  const animSpeed = (settings.animation_speed || "normal") as "slow" | "normal" | "fast";
  const isAnimated = animStyle !== "none";

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cacheRef = useRef<AnimatedRendererCache | null>(null);
  const phaseRef = useRef<number>(0);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [canvasReady, setCanvasReady] = useState(false);
  const [canvasDims, setCanvasDims] = useState<{ w: number; h: number } | null>(null);
  const [isVisible, setIsVisible] = useState(true);

  // Exclude animation_speed & serialize settings only when settings reference changes
  const settingsSig = useMemo(() => {
    const { animation_speed: _spd, ...visual } = settings;
    return JSON.stringify(visual);
  }, [settings]);

  // Track responsive visibility (lg:hidden / hidden lg:grid) & tab visibility so hidden mounts stay idle
  useEffect(() => {
    const checkVisibility = () => {
      setIsVisible(!isHostHidden(canvasRef.current));
    };
    checkVisibility();
    window.addEventListener("resize", checkVisibility);
    document.addEventListener("visibilitychange", checkVisibility);
    return () => {
      window.removeEventListener("resize", checkVisibility);
      document.removeEventListener("visibilitychange", checkVisibility);
    };
  }, [isAnimated]);

  // Build QR matrix & animation cache only when settings or visibility change (never on play/pause/speed)
  useEffect(() => {
    if (!isAnimated) {
      cacheRef.current = null;
      phaseRef.current = 0;
      setCanvasReady(false);
      setCanvasDims(null);
      return;
    }
    if (!isVisible) return;

    let cancelled = false;

    async function buildCache() {
      try {
        const config = await resolveClientCanvasConfig(settings, { targetSize: 440 });
        if (cancelled) return;

        const baseRes = renderQRToCanvas({ ...config, animationPhase: undefined });
        if (cancelled) return;

        const cache = prepareAnimationCache(baseRes.canvas, config);
        if (cancelled) return;
        cacheRef.current = cache;

        const targetCanvas = canvasRef.current;
        if (targetCanvas) {
          const drawn = renderAnimatedFrameFromCache(cache, phaseRef.current, targetCanvas);
          setCanvasDims((prev) =>
            prev && prev.w === drawn.width && prev.h === drawn.height
              ? prev
              : { w: drawn.width, h: drawn.height }
          );
          setCanvasReady(true);
        }
        setCacheVersion((v) => v + 1);
      } catch (err) {
        console.warn("[QRPreviewDisplay] Animated preview fallback to static:", err);
        if (!cancelled) {
          cacheRef.current = null;
          setCanvasReady(false);
        }
      }
    }

    buildCache();
    return () => {
      cancelled = true;
    };
  }, [isAnimated, isVisible, settingsSig]);

  // Lightweight RAF playback loop — toggling Pause/Resume/Speed never rebuilds QR geometry
  useEffect(() => {
    const cache = cacheRef.current;
    if (!isAnimated || !isVisible || isPaused || !cache) {
      return;
    }

    let cancelled = false;
    let rafId = 0;
    const periodMs = (ANIMATION_SPEED_MS[animSpeed] || 50) * 20;
    const frameInterval = Math.max(28, ANIMATION_SPEED_MS[animSpeed] || 50);
    const startTs = performance.now() - phaseRef.current * periodMs;
    let lastDraw = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      if (now - lastDraw >= frameInterval) {
        lastDraw = now;
        const phase = (((now - startTs) % periodMs) + periodMs) % periodMs / periodMs;
        phaseRef.current = phase;
        const targetCanvas = canvasRef.current;
        if (targetCanvas && cacheRef.current) {
          renderAnimatedFrameFromCache(cacheRef.current, phase, targetCanvas);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isAnimated, animSpeed, isPaused, isVisible, cacheVersion]);

  if (!isAnimated) {
    return (
      <img
        src={imageUrl || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E"}
        alt={alt}
        width={width}
        height={height}
        fetchPriority={fetchPriority}
        className={className}
        style={style}
      />
    );
  }

  const isNonSquare = Boolean(canvasDims && canvasDims.w !== canvasDims.h);
  const canvasClassName = (
    isNonSquare
      ? className
          .split(/\s+/)
          .filter(Boolean)
          .map((tok) =>
            tok === "aspect-square"
              ? ""
              : tok === "w-full"
                ? "w-auto max-w-full"
                : tok === "h-full"
                  ? "h-auto max-h-full"
                  : tok
          )
          .filter(Boolean)
          .join(" ")
      : className
          .split(/\s+/)
          .filter((tok) => tok && tok !== "aspect-square")
          .join(" ")
  ).trim();

  return (
    <div className="contents">
      <canvas
        ref={canvasRef}
        aria-label={alt}
        width={canvasDims?.w ?? width}
        height={canvasDims?.h ?? height}
        className={`${canvasClassName} ${canvasReady ? "block" : "hidden"}`}
        style={{
          ...style,
          ...(canvasDims ? { aspectRatio: `${canvasDims.w} / ${canvasDims.h}` } : {}),
        }}
      />
      {!canvasReady && (
        <img
          src={imageUrl || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E"}
          alt={alt}
          width={width}
          height={height}
          fetchPriority={fetchPriority}
          className={className}
          style={style}
        />
      )}
    </div>
  );
}

