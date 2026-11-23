import qrcode from 'qrcode-generator';

export interface QRMatrixResult {
  modules: boolean[][];
  modulesCount: number;
}

/**
 * Generates the raw boolean module matrix using Reed-Solomon Error Correction.
 * Runs in under 1 millisecond on modern JavaScript engines.
 */
export function generateQRMatrix(data: string, errorCorrection: 'L' | 'M' | 'Q' | 'H' = 'H'): QRMatrixResult {
  // TypeNumber 0 tells the generator to auto-calculate the smallest valid version
  const qr = qrcode(0, errorCorrection);
  qr.addData(data || 'https://example.com');
  qr.make();

  const count = qr.getModuleCount();
  const modules: boolean[][] = [];

  for (let r = 0; r < count; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < count; c++) {
      row.push(qr.isDark(r, c));
    }
    modules.push(row);
  }

  return {
    modules,
    modulesCount: count
  };
}

/**
 * Checks if a module coordinate belongs to one of the three 7x7 corner finder patterns.
 */
export function isFinderEyeModule(row: number, col: number, count: number): boolean {
  // Top-Left (7x7 plus 1 module separator zone = 8x8)
  if (row < 8 && col < 8) return true;
  // Top-Right
  if (row < 8 && col >= count - 8) return true;
  // Bottom-Left
  if (row >= count - 8 && col < 8) return true;
  return false;
}

/**
 * Clears modules behind the central logo area to prevent dots showing through.
 */
export function clearLogoAreaModules(modules: boolean[][], count: number, logoSizeRatio: number, clearMargin = 0.5): void {
  const cx = (count - 1) / 2.0;
  const cy = (count - 1) / 2.0;
  const logoModuleWidth = (count + 8) * logoSizeRatio;
  const clearRadius = (logoModuleWidth / 2.0) + clearMargin;
  const clearRadiusSq = clearRadius * clearRadius;

  for (let y = 0; y < count; y++) {
    const dy = y - cy;
    const dySq = dy * dy;
    for (let x = 0; x < count; x++) {
      const dx = x - cx;
      if (dx * dx + dySq < clearRadiusSq) {
        if (!isFinderEyeModule(y, x, count)) {
          modules[y][x] = false;
        }
      }
    }
  }
}
