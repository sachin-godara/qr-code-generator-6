import qrcode from 'qrcode-generator';

export interface QRMatrixResult {
  modules: boolean[][];
  modulesCount: number;
  version?: number;
  requestedEC?: 'L' | 'M' | 'Q' | 'H';
  effectiveEC?: 'L' | 'M' | 'Q' | 'H';
  wasSteppedDown?: boolean;
}

export const ZONE_DATA = 0;
export const ZONE_FINDER = 1;
export const ZONE_ALIGNMENT = 2;
export const ZONE_TIMING_FORMAT = 3;

export const ALIGNMENT_CENTERS: readonly (readonly number[])[] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
  [6, 28, 50, 72, 94],
  [6, 26, 50, 74, 98],
  [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106],
  [6, 32, 58, 84, 110],
  [6, 30, 58, 86, 114],
  [6, 34, 62, 90, 118],
  [6, 26, 50, 74, 98, 122],
  [6, 30, 54, 78, 102, 126],
  [6, 26, 52, 78, 104, 130],
  [6, 30, 56, 82, 108, 134],
  [6, 34, 60, 86, 112, 138],
  [6, 30, 58, 86, 114, 142],
  [6, 34, 62, 90, 118, 146],
  [6, 30, 54, 78, 102, 126, 150],
  [6, 24, 50, 76, 102, 128, 154],
  [6, 28, 54, 80, 106, 132, 158],
  [6, 32, 58, 84, 110, 136, 162],
  [6, 26, 54, 82, 110, 138, 166],
  [6, 30, 58, 86, 114, 142, 170],
];

const EC_FALLBACK_CHAIN: readonly ('L' | 'M' | 'Q' | 'H')[] = ['H', 'Q', 'M', 'L'];

function buildMatrixForEC(
  safeData: string,
  ec: 'L' | 'M' | 'Q' | 'H',
  minVersion = 0
) {
  const qrAuto = qrcode(0, ec);
  qrAuto.addData(safeData);
  qrAuto.make();

  const autoCount = qrAuto.getModuleCount();
  const autoVersion = Math.max(1, Math.round((autoCount - 17) / 4));
  const targetMin = Math.max(0, Math.min(40, Math.round(minVersion || 0)));

  let qr = qrAuto;
  if (targetMin > autoVersion) {
    type TypeNumber = Parameters<typeof qrcode>[0];
    const qrPadded = qrcode(targetMin as TypeNumber, ec);
    qrPadded.addData(safeData);
    qrPadded.make();
    qr = qrPadded;
  }
  return qr;
}

/**
 * Generates the raw boolean module matrix using Reed-Solomon Error Correction.
 * Optionally pads up to minVersion without risking overflow when payload exceeds minVersion,
 * and gracefully steps down EC (H -> Q -> M -> L) if payload exceeds Version 40 capacity.
 */
export function generateQRMatrix(
  data: string,
  errorCorrection: 'L' | 'M' | 'Q' | 'H' = 'M',
  minVersion = 0
): QRMatrixResult {
  const safeData = data || 'https://example.com';
  const startIdx = Math.max(0, EC_FALLBACK_CHAIN.indexOf(errorCorrection));
  const candidates = EC_FALLBACK_CHAIN.slice(startIdx);

  let qr: ReturnType<typeof qrcode> | null = null;
  let effectiveEC: 'L' | 'M' | 'Q' | 'H' = errorCorrection;
  let lastErr: unknown = null;

  for (const ec of candidates) {
    try {
      qr = buildMatrixForEC(safeData, ec, minVersion);
      effectiveEC = ec;
      break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!qr) {
    throw lastErr instanceof Error ? lastErr : new Error('Payload exceeds QR Version 40 capacity');
  }

  const count = qr.getModuleCount();
  const version = Math.max(1, Math.round((count - 17) / 4));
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
    modulesCount: count,
    version,
    requestedEC: errorCorrection,
    effectiveEC,
    wasSteppedDown: effectiveEC !== errorCorrection,
  };
}

/**
 * Checks if a module coordinate belongs to one of the three 7x7 corner finder patterns (+ 1px separator).
 */
export function isFinderEyeModule(row: number, col: number, count: number): boolean {
  if (row < 8 && col < 8) return true;
  if (row < 8 && col >= count - 8) return true;
  if (row >= count - 8 && col < 8) return true;
  return false;
}

/**
 * Returns non-overlapping (row, col) alignment pattern centers for a matrix of size count.
 */
export function getAlignmentCenters(count: number): Array<[number, number]> {
  const version = Math.max(1, Math.min(40, Math.round((count - 17) / 4)));
  const coords = ALIGNMENT_CENTERS[version - 1] || [];
  const centers: Array<[number, number]> = [];
  for (const ar of coords) {
    for (const ac of coords) {
      if ((ar < 9 && ac < 9) || (ar < 9 && ac >= count - 9) || (ar >= count - 9 && ac < 9)) {
        continue;
      }
      centers.push([ar, ac]);
    }
  }
  return centers;
}

/**
 * Classifies each (r, c) module into ISO structural zones as a flat Uint8Array (row * count + col).
 */
export function classifyQRZones(count: number): Uint8Array {
  const zones = new Uint8Array(count * count);
  const version = Math.max(1, Math.min(40, Math.round((count - 17) / 4)));

  // Timing strips
  for (let i = 0; i < count; i++) {
    zones[6 * count + i] = ZONE_TIMING_FORMAT;
    zones[i * count + 6] = ZONE_TIMING_FORMAT;
  }

  // Format info strips
  for (let i = 0; i < 9; i++) {
    zones[8 * count + i] = ZONE_TIMING_FORMAT;
    zones[i * count + 8] = ZONE_TIMING_FORMAT;
  }
  for (let c = count - 8; c < count; c++) {
    zones[8 * count + c] = ZONE_TIMING_FORMAT;
  }
  for (let r = count - 7; r < count; r++) {
    zones[r * count + 8] = ZONE_TIMING_FORMAT;
  }

  // Version info blocks (Version 7+)
  if (version >= 7) {
    for (let r = 0; r < 6; r++) {
      for (let c = count - 11; c < count - 8; c++) {
        zones[r * count + c] = ZONE_TIMING_FORMAT;
      }
    }
    for (let r = count - 11; r < count - 8; r++) {
      for (let c = 0; c < 6; c++) {
        zones[r * count + c] = ZONE_TIMING_FORMAT;
      }
    }
  }

  // Alignment patterns (5x5)
  for (const [ar, ac] of getAlignmentCenters(count)) {
    for (let dr = -2; dr <= 2; dr++) {
      const rr = ar + dr;
      if (rr < 0 || rr >= count) continue;
      for (let dc = -2; dc <= 2; dc++) {
        const cc = ac + dc;
        if (cc < 0 || cc >= count) continue;
        zones[rr * count + cc] = ZONE_ALIGNMENT;
      }
    }
  }

  // Finder + separator zones (8x8)
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (isFinderEyeModule(r, c, count)) {
        zones[r * count + c] = ZONE_FINDER;
      }
    }
  }

  return zones;
}

/**
 * Checks if a coordinate falls inside the central logo clearance radius.
 */
export function isModuleInLogoClearZone(
  row: number,
  col: number,
  count: number,
  logoSizeRatio: number,
  clearMargin = 0.5,
  quietZone = 4
): boolean {
  if (clearMargin < 0 || isFinderEyeModule(row, col, count)) return false;
  const cx = (count - 1) / 2.0;
  const cy = (count - 1) / 2.0;
  const logoModuleWidth = (count + 2 * Math.max(0, quietZone)) * logoSizeRatio;
  const clearRadius = (logoModuleWidth / 2.0) + clearMargin;
  const dx = col - cx;
  const dy = row - cy;
  return dx * dx + dy * dy < clearRadius * clearRadius;
}

/**
 * Clears modules behind the central logo area to prevent dots showing through.
 */
export function clearLogoAreaModules(
  modules: boolean[][],
  count: number,
  logoSizeRatio: number,
  clearMargin = 0.5,
  quietZone = 4
): void {
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (isModuleInLogoClearZone(y, x, count, logoSizeRatio, clearMargin, quietZone)) {
        modules[y][x] = false;
      }
    }
  }
}

export interface NativeQRSizeEstimate {
  modulesCount: number;
  version: number;
  totalModules: number;
  boxSize: number;
  nativePx: number;
  effectiveEC: 'L' | 'M' | 'Q' | 'H';
  wasSteppedDown: boolean;
  overflowed: boolean;
}

/**
 * Computes exact unscaled pixel dimensions for a QR grid using (modules + 2 * quietZone) * boxSize.
 */
export function estimateNativeQRPixelSize(
  data: string,
  errorCorrection: 'L' | 'M' | 'Q' | 'H' | string = 'M',
  quietZone = 4,
  boxSize = 10
): NativeQRSizeEstimate {
  const ecUpper = String(errorCorrection || 'M').toUpperCase();
  const safeEc = (ecUpper === 'L' || ecUpper === 'M' || ecUpper === 'Q' || ecUpper === 'H' ? ecUpper : 'M') as
    | 'L'
    | 'M'
    | 'Q'
    | 'H';
  const qz = Math.max(0, Math.round(quietZone));
  const bs = Math.max(1, Math.round(boxSize));
  try {
    const res = generateQRMatrix(data || 'https://example.com', safeEc);
    const totalModules = res.modulesCount + 2 * qz;
    return {
      modulesCount: res.modulesCount,
      version: res.version ?? Math.max(1, Math.round((res.modulesCount - 17) / 4)),
      totalModules,
      boxSize: bs,
      nativePx: totalModules * bs,
      effectiveEC: res.effectiveEC ?? safeEc,
      wasSteppedDown: Boolean(res.wasSteppedDown),
      overflowed: false,
    };
  } catch {
    const fallbackModules = 177;
    const totalModules = fallbackModules + 2 * qz;
    return {
      modulesCount: fallbackModules,
      version: 40,
      totalModules,
      boxSize: bs,
      nativePx: totalModules * bs,
      effectiveEC: 'L',
      wasSteppedDown: true,
      overflowed: true,
    };
  }
}
