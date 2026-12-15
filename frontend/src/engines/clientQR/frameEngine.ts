import type { AnyCanvas } from './canvasFactory';
import { applyCommercialFrame, COMMERCIAL_TEXT_STYLES } from './commercialFrames';
import { applyRealworldFrame, REALWORLD_TEXT_STYLES } from './frames/realworldFrames';
import type { CanvasQRConfig } from './types';
import {
  getCanvasFont,
  fitFontSize,
  hexToRgb,
  hexToRgbaStr,
  shadeHex,
} from './frames/colorAndFontUtils';
import { applyBasicLayoutFrame } from './frames/layoutBasicFrames';
import { applyThemedLayoutFrame } from './frames/layoutThemedFrames';
import { applyBannerTextFrame } from './frames/textBannerFrames';
import { applySceneTextFrame } from './frames/textSceneFrames';
import { applyIconicFrame, isIconicStyle } from './frames/iconicSilhouetteFrames';

export { getCanvasFont, fitFontSize, hexToRgb, hexToRgbaStr, shadeHex };

/**
 * Wraps the raw QR canvas with the selected Layout Frame style.
 */
export function applyLayoutFrame(
  qrCanvas: AnyCanvas,
  config: CanvasQRConfig
): AnyCanvas {
  const style = config.frameStyle || 'none';
  if (style === 'none') {
    return qrCanvas;
  }

  const qrW = qrCanvas.width;
  const qrH = qrCanvas.height;
  const frameColor = config.frameColor || '#000000';
  const pad = config.framePadding ?? 20;
  const borderThickness = Math.max(1, config.frameBorder ?? 10);
  const cornerRadius = Math.max(0, config.frameRadius ?? 15);
  const sf = config.scaleFactor || 1;
  const sc = (val: number) => Math.round(val * sf);

  const params = {
    qrCanvas,
    config,
    qrW,
    qrH,
    style,
    frameColor,
    pad,
    borderThickness,
    cornerRadius,
    sf,
    sc,
  };

  return applyBasicLayoutFrame(params) ?? applyThemedLayoutFrame(params) ?? qrCanvas;
}

/**
 * Wraps the base QR canvas with the selected Text Style.
 */
export function applyTextFrame(
  baseCanvas: AnyCanvas,
  config: CanvasQRConfig
): AnyCanvas {
  const textStyle = config.textStyle || 'none';
  if (textStyle === 'none') {
    return baseCanvas;
  }
  if (COMMERCIAL_TEXT_STYLES.has(textStyle.trim().toLowerCase())) {
    return applyCommercialFrame(baseCanvas, config);
  }
  if (REALWORLD_TEXT_STYLES.has(textStyle.trim().toLowerCase())) {
    return applyRealworldFrame(baseCanvas, config);
  }
  if (isIconicStyle(textStyle)) {
    return applyIconicFrame(baseCanvas, config);
  }

  const text = config.frameText !== undefined ? config.frameText : 'SCAN ME';
  const qrW = baseCanvas.width;
  const qrH = baseCanvas.height;
  const frameColor = config.frameColor || '#000000';
  const textColor = config.frameTextColor || '#ffffff';
  const fontName = config.fontName || 'Outfit (Modern)';
  const textSize = config.frameTextSize || 40;
  const pad = config.framePadding ?? 20;
  const cornerRadius = Math.max(0, config.frameRadius ?? 15);
  const borderThickness = Math.max(0, config.frameBorder ?? 10);
  const sf = config.scaleFactor || 1;
  const sc = (val: number) => Math.round(val * sf);

  const params = {
    baseCanvas,
    config,
    textStyle,
    text,
    qrW,
    qrH,
    frameColor,
    textColor,
    fontName,
    textSize,
    pad,
    cornerRadius,
    borderThickness,
    sf,
    sc,
  };

  return applyBannerTextFrame(params) ?? applySceneTextFrame(params) ?? baseCanvas;
}
