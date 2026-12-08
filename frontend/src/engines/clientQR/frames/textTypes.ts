import type { AnyCanvas } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';

export interface TextFrameParams {
  baseCanvas: AnyCanvas;
  config: CanvasQRConfig;
  textStyle: string;
  text: string;
  qrW: number;
  qrH: number;
  frameColor: string;
  textColor: string;
  fontName: string;
  textSize: number;
  pad: number;
  cornerRadius: number;
  borderThickness: number;
  sf: number;
  sc: (val: number) => number;
}
