import { createCanvas, type AnyCanvas } from './canvasFactory';
import type { CanvasQRConfig } from './types';
import { generateQRMatrix, isFinderEyeModule, clearLogoAreaModules } from './qrMatrix';
import { DOT_DRAWER_REGISTRY, type ModuleNeighbors } from './drawerRegistry';
import { EYE_FRAME_REGISTRY, EYEBALL_REGISTRY } from './eyeRegistry';
import { applyLayoutFrame, applyTextFrame } from './frameEngine';
import { applySilhouetteFrame } from './silhouetteEngine';
import { processLogoImage } from './logoProcessor';
import { ACTIVE_HALFTONE_MODES, type HalftoneActiveMode, renderHalftoneMatrix } from './halftone';
import {
  applyRisographEffect,
  prepareAnimationCache,
  renderAnimatedFrameFromCache,
} from './animationEngine';

export interface RenderResult {
  canvas: AnyCanvas;
  renderTimeMs: number;
  dataUrl: string;
  modulesCount: number;
}

const AUTO_ALIGN_EYE_MAP: Record<string, Record<'tl' | 'tr' | 'bl', string>> = {
  droplet_tl: { tl: 'droplet_tl', tr: 'droplet_tr', bl: 'droplet_bl' },
  droplet_tr: { tl: 'droplet_tr', tr: 'droplet_tl', bl: 'droplet_br' },
  droplet_bl: { tl: 'droplet_bl', tr: 'droplet_br', bl: 'droplet_tl' },
  droplet_br: { tl: 'droplet_br', tr: 'droplet_bl', bl: 'droplet_tr' },
  perfect_leaf_tl: { tl: 'perfect_leaf_tl', tr: 'perfect_leaf_tr', bl: 'perfect_leaf_tr' },
  perfect_leaf_tr: { tl: 'perfect_leaf_tr', tr: 'perfect_leaf_tl', bl: 'perfect_leaf_tl' },
  leaf: { tl: 'leaf', tr: 'leaf_opposite', bl: 'leaf_opposite' },
  leaf_opposite: { tl: 'leaf_opposite', tr: 'leaf', bl: 'leaf' },
  left_rounded: { tl: 'left_rounded', tr: 'right_rounded', bl: 'left_rounded' },
  right_rounded: { tl: 'right_rounded', tr: 'left_rounded', bl: 'right_rounded' },
  shield: { tl: 'shield', tr: 'shield', bl: 'shield_opposite' },
  shield_opposite: { tl: 'shield_opposite', tr: 'shield_opposite', bl: 'shield' },
};

function resolveAutoAlignedEyeStyle(
  style: string,
  cornerId: 'tl' | 'tr' | 'bl',
  autoAlign: boolean
): string {
  if (!autoAlign) return style;
  return AUTO_ALIGN_EYE_MAP[style]?.[cornerId] ?? style;
}

export function renderQRToCanvas(config: CanvasQRConfig): RenderResult {
  const t0 = performance.now();

  const rawHtMode = (config.halftoneMode || 'none').toLowerCase();
  const rawHtPreset = config.halftonePreset || 'none';
  const hasMaskArt =
    (config.halftoneMaskType === 'logo' && Boolean(config.halftoneLogoName?.trim()) && config.halftoneLogoName !== 'None') ||
    (config.halftoneMaskType === 'monogram' && Boolean(config.halftoneMonogramText?.trim()));
  const activeModes = ACTIVE_HALFTONE_MODES as readonly string[];
  const effectiveHalftoneMode: 'none' | HalftoneActiveMode = activeModes.includes(rawHtMode)
    ? (rawHtMode as HalftoneActiveMode)
    : rawHtMode === 'none' && (rawHtPreset !== 'none' || hasMaskArt)
      ? 'smooth'
      : 'none';
  const isHalftone = effectiveHalftoneMode !== 'none';
  const minVer = isHalftone ? (config.halftoneMinVersion || 0) : 0;

  // 1. Matrix generation (pure math, < 1ms)
  const { modules, modulesCount } = generateQRMatrix(config.data, config.errorCorrection, minVer);

  // 2. Clear center modules if logo exists (halftone path skips pips cleanly without mutating modules to 0)
  const initialQz = config.quietZone ?? 4;
  const logoClearSize = config.logoClearSize ?? 0.5;
  if (config.logoImage && !isHalftone) {
    clearLogoAreaModules(modules, modulesCount, config.logoSizeRatio || 0.18, logoClearSize, initialQz);
  }

  // 1. Determine whether frames or canvas effects are active
  const hasSilhouette = Boolean(config.silhouetteStyle && config.silhouetteStyle !== 'none');
  const hasFrames = Boolean(
    hasSilhouette ||
    (config.frameStyle && config.frameStyle !== 'none') ||
    (config.textStyle && config.textStyle !== 'none')
  );
  const hasCanvasEffects = Boolean(
    (config.outerBorderWidth && config.outerBorderWidth > 0) ||
    (config.canvasRadius && config.canvasRadius > 0) ||
    (config.shadowEffect && config.shadowEffect !== 'none')
  );

  // Calculate native scaling factor if targetSize is requested
  const baseBoxSize = config.boxSize || 10;
  const qz = initialQz;
  const moduleScale = baseBoxSize / 10;
  const baseRawQrSize = (modulesCount + qz * 2) * baseBoxSize;

  const effectivePad = config.framePadding ?? 20;
  const effectiveRadius = config.frameRadius ?? 15;
  const effectiveBorder = config.frameBorder ?? 10;
  const effectiveTextSize = config.frameTextSize || 40;
  const effectiveLogoPad = config.logoCardPadding ?? 10;

  let scaleFactor = config.scaleFactor || 1;
  let designScale = scaleFactor * moduleScale;
  let s = baseBoxSize;
  let renderConfig: CanvasQRConfig = {
    ...config,
    scaleFactor: designScale,
    boxSize: s,
    framePadding: Math.round(effectivePad * designScale),
    frameRadius: Math.max(0, Math.round(effectiveRadius * designScale)),
    frameBorder: effectiveBorder > 0 ? Math.max(1, Math.round(effectiveBorder * designScale)) : 0,
    frameTextSize: Math.max(4, Math.round(effectiveTextSize * designScale)),
    outerBorderWidth: config.outerBorderWidth ? Math.max(1, Math.round(config.outerBorderWidth * designScale)) : 0,
    canvasRadius: config.canvasRadius ? Math.max(1, Math.round(config.canvasRadius * designScale)) : 0,
    logoCardPadding: config.logoCardPadding !== undefined
      ? (config.logoCardPadding > 0 ? Math.round(config.logoCardPadding * designScale) : 0)
      : Math.round(effectiveLogoPad * designScale),
  };

  if (config.targetSize && config.targetSize > 0) {
    if (!hasFrames && !hasCanvasEffects) {
      if (config.noStretching) {
        const totalModules = modulesCount + qz * 2;
        s = Math.max(1, Math.floor(config.targetSize / totalModules));
        scaleFactor = s / baseBoxSize;
      } else {
        scaleFactor = Math.max(0.1, config.targetSize / baseRawQrSize);
        s = Math.max(2, Math.round(baseBoxSize * scaleFactor));
      }
      designScale = scaleFactor * moduleScale;
      renderConfig = {
        ...config,
        scaleFactor: designScale,
        boxSize: s,
        outerBorderWidth: 0,
        canvasRadius: 0,
        logoCardPadding: config.logoCardPadding !== undefined
          ? Math.round(config.logoCardPadding * designScale)
          : Math.round(effectiveLogoPad * designScale),
      };
    } else {
      // For framed QR codes or canvas effects:
      // Measure base unscaled card dimensions (calibrated to moduleScale) to determine exact aspect ratio & scaleFactor
      const baseMeasure = renderQRToCanvas({
        ...config,
        targetSize: undefined,
        scaleFactor: 1,
        boxSize: baseBoxSize,
        animationPhase: undefined,
      });
      const baseW = baseMeasure.canvas.width;
      const baseH = baseMeasure.canvas.height;
      const baseMaxDim = Math.max(baseW, baseH);

      if (baseMaxDim > 0) {
        scaleFactor = config.targetSize / baseMaxDim;
      }

      if (config.noStretching) {
        const totalModules = modulesCount + qz * 2;
        const availableForQr = Math.max(totalModules, Math.round(baseRawQrSize * scaleFactor));
        s = Math.max(1, Math.floor(availableForQr / totalModules));
      } else {
        s = Math.max(2, Math.round(baseBoxSize * scaleFactor));
      }

      designScale = scaleFactor * moduleScale;

      renderConfig = {
        ...config,
        scaleFactor: designScale,
        targetSize: undefined,
        boxSize: s,
        framePadding: Math.round(effectivePad * designScale),
        frameRadius: Math.max(0, Math.round(effectiveRadius * designScale)),
        frameBorder: effectiveBorder > 0 ? Math.max(1, Math.round(effectiveBorder * designScale)) : 0,
        frameTextSize: Math.max(4, Math.round(effectiveTextSize * designScale)),
        outerBorderWidth: config.outerBorderWidth ? Math.max(1, Math.round(config.outerBorderWidth * designScale)) : 0,
        canvasRadius: config.canvasRadius ? Math.max(1, Math.round(config.canvasRadius * designScale)) : 0,
        logoCardPadding: Math.round(effectiveLogoPad * designScale),
      };
    }
  }

  const rawQrSize = (modulesCount + qz * 2) * s;

  // Primary QR Canvas
  let qrCanvas = createCanvas(rawQrSize, rawQrSize);
  qrCanvas.width = rawQrSize;
  qrCanvas.height = rawQrSize;
  let ctx = qrCanvas.getContext('2d', { willReadFrequently: true }) as any;
  if (!ctx) throw new Error('Could not create 2D canvas context');

  // Background
  if (!config.bgTransparent) {
    ctx.fillStyle = config.bgColor || '#ffffff';
    ctx.fillRect(0, 0, rawQrSize, rawQrSize);
  }

  // Background Image OR Halftone QR Matrix
  if (isHalftone) {
    renderHalftoneMatrix(
      ctx,
      modules,
      modulesCount,
      config,
      s,
      qz,
      effectiveHalftoneMode as HalftoneActiveMode
    );
  } else {
    // Background Image (Aspect-preserving cover-fit with opacity)
    if (config.bgImage) {
      const bgImg = config.bgImage;
      const imgW = (bgImg as any).width || (bgImg as any).naturalWidth || 0;
      const imgH = (bgImg as any).height || (bgImg as any).naturalHeight || 0;
      if (imgW > 0 && imgH > 0) {
        ctx.save();
        const opacity = (config.bgImageOpacity ?? 100) / 100;
        ctx.globalAlpha = Math.max(0, Math.min(1, opacity));

        const scale = Math.max(rawQrSize / imgW, rawQrSize / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const dx = (rawQrSize - drawW) / 2;
        const dy = (rawQrSize - drawH) / 2;

        ctx.drawImage(bgImg, dx, dy, drawW, drawH);
        ctx.restore();
      }
    }

    // Gradient or solid color for dots
    let dotFillStyle: string | CanvasGradient = config.dotsColor || '#000000';
    if (config.gradientType && config.gradientType !== 'solid' && config.dotsColorEnd) {
      const end = config.dotsColorEnd;
      if (config.gradientType === 'linear-v') {
        const grad = ctx.createLinearGradient(0, 0, 0, rawQrSize);
        grad.addColorStop(0, config.dotsColor);
        grad.addColorStop(1, end);
        dotFillStyle = grad;
      } else if (config.gradientType === 'linear-h') {
        const grad = ctx.createLinearGradient(0, 0, rawQrSize, 0);
        grad.addColorStop(0, config.dotsColor);
        grad.addColorStop(1, end);
        dotFillStyle = grad;
      } else if (config.gradientType === 'radial') {
        const cx = rawQrSize / 2;
        const cy = rawQrSize / 2;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rawQrSize / 2);
        grad.addColorStop(0, config.dotsColor);
        grad.addColorStop(1, end);
        dotFillStyle = grad;
      } else if (config.gradientType === 'diagonal-tl-br') {
        const grad = ctx.createLinearGradient(0, 0, rawQrSize, rawQrSize);
        grad.addColorStop(0, config.dotsColor);
        grad.addColorStop(1, end);
        dotFillStyle = grad;
      } else if (config.gradientType === 'diagonal-tr-bl') {
        const grad = ctx.createLinearGradient(rawQrSize, 0, 0, rawQrSize);
        grad.addColorStop(0, config.dotsColor);
        grad.addColorStop(1, end);
        dotFillStyle = grad;
      }
    }

    ctx.fillStyle = dotFillStyle;
    ctx.strokeStyle = dotFillStyle;

    // Dot Drawer selection (use solid square at 1px/module to keep full module contrast)
    const drawer = (s <= 1 ? DOT_DRAWER_REGISTRY.square : DOT_DRAWER_REGISTRY[config.dotStyle]) || DOT_DRAWER_REGISTRY.square;

    // Blend mode mapping for dots when background image is present
    const BLEND_OP_MAP: Record<string, string> = {
      normal: 'source-over',
      multiply: 'multiply',
      screen: 'screen',
      overlay: 'overlay',
      soft_light: 'soft-light',
    };
    const activeBlendMode = (config.bgImage && config.bgBlendMode)
      ? (BLEND_OP_MAP[config.bgBlendMode] || 'source-over')
      : 'source-over';

    if (activeBlendMode !== 'source-over') {
      ctx.save();
      ctx.globalCompositeOperation = activeBlendMode;
    }

    // 3. Draw Dots (modules)
    for (let r = 0; r < modulesCount; r++) {
      for (let c = 0; c < modulesCount; c++) {
        if (!modules[r][c]) continue;
        // Skip finder pattern 7x7 zones (drawn separately)
        if (isFinderEyeModule(r, c, modulesCount)) continue;

        const px = (c + qz) * s;
        const py = (r + qz) * s;

        const neighbors: ModuleNeighbors = {
          n: r > 0 && modules[r - 1][c],
          s: r < modulesCount - 1 && modules[r + 1][c],
          e: c < modulesCount - 1 && modules[r][c + 1],
          w: c > 0 && modules[r][c - 1],
          nw: r > 0 && c > 0 && modules[r - 1][c - 1],
          ne: r > 0 && c < modulesCount - 1 && modules[r - 1][c + 1],
          sw: r < modulesCount - 1 && c > 0 && modules[r + 1][c - 1],
          se: r < modulesCount - 1 && c < modulesCount - 1 && modules[r + 1][c + 1]
        };

        drawer(ctx, px, py, s, neighbors);
      }
    }

    if (activeBlendMode !== 'source-over') {
      ctx.restore();
    }
  }

  // 4. Draw Custom Eyes (TL, TR, BL)
  const isLinked = config.linkEyes !== false;
  const autoAlignEyes = config.autoAlignEyes !== false;

  const defaultEyeColor = config.eyeColor || config.dotsColor || '#000000';
  const defaultEyeballColor = config.eyeballColor || defaultEyeColor;
  const bgCol = config.bgTransparent ? '#ffffff' : (config.bgColor || '#ffffff');

  const eyeCorners = [
    {
      id: 'tl',
      px: qz * s,
      py: qz * s,
      frameStyle: isLinked ? config.eyeFrameStyle : (config.eyeFrameStyleTL || config.eyeFrameStyle),
      ballStyle: isLinked ? config.eyeballStyle : (config.eyeballStyleTL || config.eyeballStyle),
      frameColor: isLinked ? defaultEyeColor : (config.eyeColorTL || defaultEyeColor),
      ballColor: isLinked ? defaultEyeballColor : (config.eyeballColorTL || defaultEyeballColor),
    },
    {
      id: 'tr',
      px: (modulesCount + qz - 7) * s,
      py: qz * s,
      frameStyle: isLinked ? config.eyeFrameStyle : (config.eyeFrameStyleTR || config.eyeFrameStyle),
      ballStyle: isLinked ? config.eyeballStyle : (config.eyeballStyleTR || config.eyeballStyle),
      frameColor: isLinked ? defaultEyeColor : (config.eyeColorTR || defaultEyeColor),
      ballColor: isLinked ? defaultEyeballColor : (config.eyeballColorTR || defaultEyeballColor),
    },
    {
      id: 'bl',
      px: qz * s,
      py: (modulesCount + qz - 7) * s,
      frameStyle: isLinked ? config.eyeFrameStyle : (config.eyeFrameStyleBL || config.eyeFrameStyle),
      ballStyle: isLinked ? config.eyeballStyle : (config.eyeballStyleBL || config.eyeballStyle),
      frameColor: isLinked ? defaultEyeColor : (config.eyeColorBL || defaultEyeColor),
      ballColor: isLinked ? defaultEyeballColor : (config.eyeballColorBL || defaultEyeballColor),
    }
  ];

  for (const corner of eyeCorners) {
    const cornerId = corner.id as 'tl' | 'tr' | 'bl';
    const renderCorner = autoAlignEyes ? cornerId : 'tl';

    // Clear finder square first if background is solid
    if (!config.bgTransparent) {
      ctx.fillStyle = bgCol;
      ctx.fillRect(corner.px, corner.py, 7 * s, 7 * s);
    }
    // Draw outer frame (use solid square at 1px/module to preserve 7x7 finder integrity)
    const resolvedFrameStyle = resolveAutoAlignedEyeStyle(corner.frameStyle, cornerId, autoAlignEyes);
    const frameKey = s <= 1 ? 'square' : resolvedFrameStyle;
    const frameDrawer = EYE_FRAME_REGISTRY[frameKey] || EYE_FRAME_REGISTRY.square;
    frameDrawer(ctx, corner.px, corner.py, s, corner.frameColor, bgCol, renderCorner);

    // Draw inner eyeball (located at offset 2*s, 2*s inside the 7*s frame)
    const resolvedBallStyle = resolveAutoAlignedEyeStyle(corner.ballStyle, cornerId, autoAlignEyes);
    const ballKey = resolvedBallStyle === 'none' ? 'none' : (s <= 1 ? 'square' : resolvedBallStyle);
    const ballDrawer = EYEBALL_REGISTRY[ballKey] || EYEBALL_REGISTRY.square;
    ballDrawer(ctx, corner.px + 2 * s, corner.py + 2 * s, s, corner.ballColor, bgCol, corner.px, corner.py);
  }

  // 4b. Risograph CMYK Misregistration Print Finish (applied before center logo so logo stays sharp)
  if (renderConfig.effectRisograph && !isHalftone) {
    qrCanvas = applyRisographEffect(qrCanvas, bgCol, s, Boolean(config.bgTransparent));
    ctx = qrCanvas.getContext('2d', { willReadFrequently: true }) as any;
  }

  // 5. Draw Logo
  if (config.logoImage) {
    const logo = processLogoImage(
      config.logoImage,
      config.removeLogoBg,
      config.logoBgColor,
      config.logoBgTolerance
    );
    const baseW = rawQrSize * (config.logoSizeRatio || 0.18);
    const logoW = (logo as any).naturalWidth || logo.width || 1;
    const logoH = (logo as any).naturalHeight || logo.height || 1;
    const aspect = logoH / logoW;
    const baseH = baseW * aspect;

    const lx = (rawQrSize - baseW) / 2;
    const ly = (rawQrSize - baseH) / 2;
    const pad = renderConfig.logoCardPadding ?? Math.round(10 * (hasFrames ? 1 : designScale));

    // Card background
    if (config.logoCardShape && config.logoCardShape !== 'none') {
      ctx.save();
      ctx.fillStyle = config.logoBgColor || '#ffffff';
      const cardW = baseW + pad * 2;
      const cardH = baseH + pad * 2;
      const cardX = (rawQrSize - cardW) / 2;
      const cardY = (rawQrSize - cardH) / 2;

      if (config.logoCardShape === 'circle') {
        ctx.beginPath();
        ctx.arc(rawQrSize / 2, rawQrSize / 2, Math.max(cardW, cardH) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (config.logoCardShape === 'rounded') {
        const radius = Math.max(8, Math.min(cardW, cardH) * 0.2);
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, radius);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.drawImage(logo, lx, ly, baseW, baseH);
    if (logo !== config.logoImage && typeof (logo as any).width === 'number') {
      (logo as any).width = 0;
      (logo as any).height = 0;
    }
  }

  // 6. Apply Silhouette Camouflage OR Layout Frame & Text Banner Frame
  let framedCanvas = qrCanvas;
  if (hasSilhouette) {
    const effDotStyle =
      isHalftone && renderConfig.dotStyle === 'square'
        ? (renderConfig.halftonePipShape || 'circle')
        : renderConfig.dotStyle;
    framedCanvas = applySilhouetteFrame(framedCanvas, renderConfig, modulesCount, s, effDotStyle);
  } else if (config.frameStyle && config.frameStyle !== 'none') {
    framedCanvas = applyLayoutFrame(framedCanvas, renderConfig);
  }
  if (config.textStyle && config.textStyle !== 'none') {
    framedCanvas = applyTextFrame(framedCanvas, renderConfig);
  }

  // 7. Apply Canvas Effects (Outer Border, Radius, Shadow) around the final framed card
  let finalCanvas = framedCanvas;
  const curW = framedCanvas.width;
  const curH = framedCanvas.height;
  const bWidth = renderConfig.outerBorderWidth || 0;
  const radius = renderConfig.canvasRadius || 0;
  // Contour shadow already rendered by applySilhouetteFrame when outerBorderWidth === 0
  const shadow =
    config.bgTransparent || (hasSilhouette && bWidth === 0)
      ? 'none'
      : (renderConfig.shadowEffect || 'none');
  const skipSilhouetteTransparentClip = Boolean(hasSilhouette && bWidth === 0 && config.bgTransparent);

  if (!skipSilhouetteTransparentClip && (bWidth > 0 || radius > 0 || shadow !== 'none')) {
    const effectScale = designScale;
    const blur = shadow !== 'none'
      ? Math.round((shadow === 'soft' ? 24 : shadow === 'elevated' ? 36 : 28) * effectScale)
      : 0;
    const offY = shadow !== 'none'
      ? Math.round((shadow === 'elevated' ? 12 : shadow === 'soft' ? 6 : 0) * effectScale)
      : 0;

    // Clearance margin: ensure full blur + offset + safety margin fits without clipping
    const shadowPad = Math.max(2, Math.round(10 * effectScale));
    const padX = shadow !== 'none' ? Math.round(blur * 1.5 + shadowPad) : 0;
    const padY = shadow !== 'none' ? Math.round(blur * 1.5 + offY + shadowPad) : 0;
    const cardW = curW + bWidth * 2;
    const cardH = curH + bWidth * 2;
    let borderR = Math.min(radius, Math.floor(Math.min(cardW, cardH) / 2));
    if (!hasFrames) {
      const maxSafeUnframedR = bWidth + Math.floor(qz * s * 3.4142);
      borderR = Math.min(borderR, maxSafeUnframedR);
    }
    const totalW = cardW + padX * 2;
    const totalH = cardH + padY * 2;

    const fxCanvas = createCanvas(totalW, totalH);
    fxCanvas.width = totalW;
    fxCanvas.height = totalH;
    const fxCtx = fxCanvas.getContext('2d') as any;
    if (fxCtx) {
      fxCtx.save();

      // Shadow
      if (shadow !== 'none') {
        fxCtx.shadowColor = config.shadowColor || (shadow === 'neon' ? 'rgba(0, 102, 255, 0.75)' : 'rgba(0, 0, 0, 0.25)');
        fxCtx.shadowBlur = blur;
        fxCtx.shadowOffsetX = 0;
        fxCtx.shadowOffsetY = offY;
      }

      // Border and Rounded Card
      const cardX = padX;
      const cardY = padY;

      // Only fill base card path when opaque or outer border is explicitly drawn
      if (!config.bgTransparent || bWidth > 0) {
        fxCtx.fillStyle = (bWidth > 0 && config.outerBorderColor)
          ? config.outerBorderColor
          : (config.bgColor || '#ffffff');
        fxCtx.beginPath();
        fxCtx.roundRect(cardX, cardY, cardW, cardH, borderR);
        fxCtx.fill();
      }

      // Clear shadow before drawing inner content so it doesn't double-cast
      fxCtx.shadowColor = 'transparent';
      fxCtx.shadowBlur = 0;
      fxCtx.shadowOffsetX = 0;
      fxCtx.shadowOffsetY = 0;

      // Clip inner region for framed card
      fxCtx.save();
      fxCtx.beginPath();
      const innerR = Math.max(0, borderR - bWidth);
      fxCtx.roundRect(cardX + bWidth, cardY + bWidth, curW, curH, innerR);
      fxCtx.clip();
      fxCtx.drawImage(framedCanvas, cardX + bWidth, cardY + bWidth);
      fxCtx.restore();

      fxCtx.restore();
      finalCanvas = fxCanvas;
    }
  }

  // 8. Target size scaling with strict aspect-ratio preservation
  if (config.targetSize && config.targetSize > 0) {
    if (
      (hasFrames || hasCanvasEffects) &&
      config.noStretching &&
      finalCanvas.width > 0 &&
      finalCanvas.height > 0 &&
      Math.max(finalCanvas.width, finalCanvas.height) > config.targetSize &&
      s > 1 &&
      !(config as any)._overshootRetry
    ) {
      const overshootRatio = config.targetSize / Math.max(finalCanvas.width, finalCanvas.height);
      const retryBs = Math.max(1, Math.min(s - 1, Math.floor(s * overshootRatio)));
      const retryDesignScale = Math.min(designScale * overshootRatio * 0.995, (retryBs / baseBoxSize) * moduleScale);
      const retryRes = renderQRToCanvas({
        ...config,
        targetSize: undefined,
        boxSize: retryBs,
        scaleFactor: retryDesignScale / (retryBs / 10),
        _overshootRetry: true,
      } as CanvasQRConfig);
      if (
        retryRes.canvas.width > 0 &&
        retryRes.canvas.height > 0 &&
        Math.max(retryRes.canvas.width, retryRes.canvas.height) <= Math.max(finalCanvas.width, finalCanvas.height)
      ) {
        finalCanvas.width = 0;
        finalCanvas.height = 0;
        finalCanvas = retryRes.canvas;
      } else {
        retryRes.canvas.width = 0;
        retryRes.canvas.height = 0;
      }
    }

    const origW = finalCanvas.width;
    const origH = finalCanvas.height;
    if (origW > 0 && origH > 0) {
      let targetW: number;
      let targetH: number;

      if (!hasFrames) {
        targetW = config.targetSize;
        targetH = config.targetSize;
      } else {
        const maxDim = Math.max(origW, origH);
        targetW = Math.max(1, Math.round(origW * (config.targetSize / maxDim)));
        targetH = Math.max(1, Math.round(origH * (config.targetSize / maxDim)));
      }

      if (config.noStretching) {
        // Native resolution (noStretching: true):
        // Never downscale/crop below natural (origW, origH); expand if smaller than target bounding box.
        const outW = Math.max(targetW, origW);
        const outH = Math.max(targetH, origH);
        if (origW !== outW || origH !== outH) {
          const paddedCanvas = createCanvas(outW, outH);
          paddedCanvas.width = outW;
          paddedCanvas.height = outH;
          const pCtx = paddedCanvas.getContext('2d') as any;
          if (pCtx) {
            const hasEffects = Boolean(
              renderConfig.outerBorderWidth || renderConfig.canvasRadius || (renderConfig.shadowEffect && renderConfig.shadowEffect !== 'none')
            );
            if (!config.bgTransparent && !hasEffects) {
              pCtx.fillStyle = config.bgColor || '#ffffff';
              pCtx.fillRect(0, 0, outW, outH);
            }
            const posX = Math.floor((outW - origW) / 2);
            const posY = Math.floor((outH - origH) / 2);
            pCtx.drawImage(finalCanvas, posX, posY);
            finalCanvas = paddedCanvas;
          }
        }
      } else {
        // Continuous resampling: scale to fit exact target bounding box (targetW, targetH)
        if (origW !== targetW || origH !== targetH) {
          const scaledCanvas = createCanvas(targetW, targetH);
          scaledCanvas.width = targetW;
          scaledCanvas.height = targetH;
          const sCtx = scaledCanvas.getContext('2d') as any;
          if (sCtx) {
            sCtx.imageSmoothingEnabled = true;
            sCtx.imageSmoothingQuality = 'high';
            sCtx.drawImage(finalCanvas, 0, 0, targetW, targetH);
            finalCanvas = scaledCanvas;
          }
        }
      }
    }
  }

  // 9. Apply Option D Animation frame compositor if explicit animationPhase is requested
  if (
    typeof config.animationPhase === 'number' &&
    config.animationStyle &&
    config.animationStyle !== 'none'
  ) {
    const animCache = prepareAnimationCache(finalCanvas, renderConfig);
    finalCanvas = renderAnimatedFrameFromCache(animCache, config.animationPhase);
  }

  const renderTimeMs = performance.now() - t0;

  return {
    canvas: finalCanvas,
    renderTimeMs,
    dataUrl: typeof (finalCanvas as any).toDataURL === 'function' ? (finalCanvas as any).toDataURL('image/png') : '',
    modulesCount
  };
}
