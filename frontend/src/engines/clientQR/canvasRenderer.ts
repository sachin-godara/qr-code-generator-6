import { createCanvas, type AnyCanvas } from './canvasFactory';
import type { CanvasQRConfig } from './types';
import { generateQRMatrix, isFinderEyeModule, clearLogoAreaModules } from './qrMatrix';
import { DOT_DRAWER_REGISTRY, type ModuleNeighbors } from './drawerRegistry';
import { EYE_FRAME_REGISTRY, EYEBALL_REGISTRY } from './eyeRegistry';
import { applyLayoutFrame, applyTextFrame } from './frameEngine';

export interface RenderResult {
  canvas: AnyCanvas;
  renderTimeMs: number;
  dataUrl: string;
  modulesCount: number;
}

export function renderQRToCanvas(config: CanvasQRConfig): RenderResult {
  const t0 = performance.now();

  // 1. Matrix generation (pure math, < 1ms)
  const { modules, modulesCount } = generateQRMatrix(config.data, config.errorCorrection);

  // 2. Clear center modules if logo exists
  if (config.logoImage) {
    clearLogoAreaModules(modules, modulesCount, config.logoSizeRatio || 0.18, 0.5);
  }

  // Calculate native scaling factor if targetSize is requested
  const baseBoxSize = config.boxSize || 12;
  const qz = config.quietZone ?? 4;
  const baseRawQrSize = (modulesCount + qz * 2) * baseBoxSize;

  let scaleFactor = 1;
  if (config.targetSize && config.targetSize > 0) {
    let baseTotalDim = baseRawQrSize;
    if (config.outerBorderWidth || config.canvasRadius || (config.shadowEffect && config.shadowEffect !== 'none')) {
      baseTotalDim += (config.outerBorderWidth || 0) * 2 + (config.shadowEffect && config.shadowEffect !== 'none' ? 80 : 0);
    }
    if (config.frameStyle && config.frameStyle !== 'none') {
      baseTotalDim += (config.framePadding ?? 20) * 2 + (config.frameBorder ?? 10) * 2;
    }
    if (config.textStyle && config.textStyle !== 'none') {
      baseTotalDim += 120; // text banner vertical expansion
    }
    if (baseTotalDim > 0) {
      scaleFactor = Math.max(0.5, config.targetSize / baseTotalDim);
    }
  }

  // Derive native scaled box size and parameters
  const s = Math.max(2, Math.round(baseBoxSize * scaleFactor));
  const rawQrSize = (modulesCount + qz * 2) * s;

  // Clone config with scaled dimensions for frameEngine and effects
  const scaledConfig: CanvasQRConfig = {
    ...config,
    boxSize: s,
    framePadding: config.framePadding !== undefined ? Math.round(config.framePadding * scaleFactor) : 0,
    frameRadius: config.frameRadius !== undefined ? Math.round(config.frameRadius * scaleFactor) : 0,
    frameBorder: config.frameBorder !== undefined ? Math.max(1, Math.round(config.frameBorder * scaleFactor)) : 1,
    frameTextSize: config.frameTextSize !== undefined ? Math.round(config.frameTextSize * scaleFactor) : 16,
    outerBorderWidth: config.outerBorderWidth !== undefined ? Math.round(config.outerBorderWidth * scaleFactor) : 0,
    canvasRadius: config.canvasRadius !== undefined ? Math.round(config.canvasRadius * scaleFactor) : 0,
    logoCardPadding: config.logoCardPadding !== undefined ? Math.round(config.logoCardPadding * scaleFactor) : 0,
  };

  // Primary QR Canvas
  const qrCanvas = createCanvas(rawQrSize, rawQrSize);
  qrCanvas.width = rawQrSize;
  qrCanvas.height = rawQrSize;
  const ctx = qrCanvas.getContext('2d', { willReadFrequently: true }) as any;
  if (!ctx) throw new Error('Could not create 2D canvas context');

  // Background
  if (!config.bgTransparent) {
    ctx.fillStyle = config.bgColor || '#ffffff';
    ctx.fillRect(0, 0, rawQrSize, rawQrSize);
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

  // Dot Drawer selection
  const drawer = DOT_DRAWER_REGISTRY[config.dotStyle] || DOT_DRAWER_REGISTRY.square;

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

  // 4. Draw Custom Eyes (TL, TR, BL)
  const isLinked = config.linkEyes !== false;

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
    // Clear finder square first if background is solid
    if (!config.bgTransparent) {
      ctx.fillStyle = bgCol;
      ctx.fillRect(corner.px, corner.py, 7 * s, 7 * s);
    }
    // Draw outer frame
    const frameDrawer = EYE_FRAME_REGISTRY[corner.frameStyle] || EYE_FRAME_REGISTRY.square;
    frameDrawer(ctx, corner.px, corner.py, s, corner.frameColor, bgCol);

    // Draw inner eyeball (located at offset 2*s, 2*s inside the 7*s frame)
    const ballDrawer = EYEBALL_REGISTRY[corner.ballStyle] || EYEBALL_REGISTRY.square;
    ballDrawer(ctx, corner.px + 2 * s, corner.py + 2 * s, s, corner.ballColor, bgCol, corner.px, corner.py);
  }

  // 5. Draw Logo
  if (config.logoImage) {
    const logo = config.logoImage;
    const baseW = rawQrSize * (config.logoSizeRatio || 0.18);
    const aspect = logo.height / (logo.width || 1);
    const baseH = baseW * aspect;

    const lx = (rawQrSize - baseW) / 2;
    const ly = (rawQrSize - baseH) / 2;
    const pad = scaledConfig.logoCardPadding ?? Math.round(10 * scaleFactor);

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
  }

  // 6. Canvas Effects (Outer Border, Radius, Shadow)
  let finalCanvas = qrCanvas;
  const bWidth = scaledConfig.outerBorderWidth || 0;
  const radius = scaledConfig.canvasRadius || 0;
  const shadow = scaledConfig.shadowEffect || 'none';

  if (bWidth > 0 || radius > 0 || shadow !== 'none') {
    const padX = shadow !== 'none' ? Math.round(40 * scaleFactor) : 0;
    const padY = shadow !== 'none' ? Math.round(40 * scaleFactor) : 0;
    const borderR = radius;
    const totalW = rawQrSize + bWidth * 2 + padX * 2;
    const totalH = rawQrSize + bWidth * 2 + padY * 2;

    const fxCanvas = createCanvas(totalW, totalH);
    fxCanvas.width = totalW;
    fxCanvas.height = totalH;
    const fxCtx = fxCanvas.getContext('2d') as any;
    if (fxCtx) {
      fxCtx.save();

      // Shadow
      if (shadow !== 'none') {
        fxCtx.shadowColor = config.shadowColor || (shadow === 'neon' ? 'rgba(0, 102, 255, 0.6)' : 'rgba(0, 0, 0, 0.2)');
        fxCtx.shadowBlur = Math.round((shadow === 'soft' ? 24 : shadow === 'elevated' ? 36 : 28) * scaleFactor);
        fxCtx.shadowOffsetY = Math.round((shadow === 'elevated' ? 12 : 6) * scaleFactor);
      }

      // Border and Rounded Card
      const cardX = padX;
      const cardY = padY;
      const cardW = rawQrSize + bWidth * 2;
      const cardH = rawQrSize + bWidth * 2;

      if (bWidth > 0) {
        fxCtx.fillStyle = config.outerBorderColor || '#000000';
        fxCtx.beginPath();
        fxCtx.roundRect(cardX, cardY, cardW, cardH, borderR);
        fxCtx.fill();
      }

      // Clip inner region for QR code
      fxCtx.save();
      fxCtx.beginPath();
      fxCtx.roundRect(cardX + bWidth, cardY + bWidth, rawQrSize, rawQrSize, Math.max(0, borderR - bWidth));
      fxCtx.clip();
      fxCtx.drawImage(qrCanvas, cardX + bWidth, cardY + bWidth);
      fxCtx.restore();

      fxCtx.restore();
      finalCanvas = fxCanvas;
    }
  }

  // 7. Apply Layout Frame & Text Banner Frame (if specified)
  if (config.frameStyle && config.frameStyle !== 'none') {
    finalCanvas = applyLayoutFrame(finalCanvas, scaledConfig);
  }
  if (config.textStyle && config.textStyle !== 'none') {
    finalCanvas = applyTextFrame(finalCanvas, scaledConfig);
  }

  // Target size scaling with strict aspect-ratio preservation
  if (config.targetSize && config.targetSize > 0) {
    const origW = finalCanvas.width;
    const origH = finalCanvas.height;
    if (origW > 0 && origH > 0) {
      const aspect = origH / origW;
      const targetW = config.targetSize;
      const targetH = Math.round(config.targetSize * aspect);

      // Ensure exact pixel dimension matching with high-quality resampling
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

  const renderTimeMs = performance.now() - t0;

  return {
    canvas: finalCanvas,
    renderTimeMs,
    dataUrl: typeof (finalCanvas as any).toDataURL === 'function' ? (finalCanvas as any).toDataURL('image/png') : '',
    modulesCount
  };
}
