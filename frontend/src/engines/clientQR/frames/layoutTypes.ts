import type { AnyCanvas } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';

export interface LayoutFrameParams {
  qrCanvas: AnyCanvas;
  config: CanvasQRConfig;
  qrW: number;
  qrH: number;
  style: string;
  frameColor: string;
  pad: number;
  borderThickness: number;
  cornerRadius: number;
  sf: number;
  sc: (val: number) => number;
}

