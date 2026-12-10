/**
 * gifEncoder.ts — Zero-dependency Pure TypeScript Median-Cut + GIF89a LZW Encoder.
 *
 * Designed specifically for crisp high-contrast vector QR animations:
 *   - Uses exact palette lossless preservation when distinct colors <= 256.
 *   - Falls back to weighted 5-bit RGB Median-Cut quantization when anti-aliased gradients > 256 colors.
 *   - Encodes Netscape 2.0 infinite looping (`loop = 0`) + Graphic Control Extension disposal=2.
 */

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
}

function packColor15(r: number, g: number, b: number): number {
  return ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
}

interface ColorBox {
  colors: Array<{ r: number; g: number; b: number; count: number }>;
  rMin: number;
  rMax: number;
  gMin: number;
  gMax: number;
  bMin: number;
  bMax: number;
}

function buildBox(items: Array<{ r: number; g: number; b: number; count: number }>): ColorBox {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
  for (const c of items) {
    if (c.r < rMin) rMin = c.r;
    if (c.r > rMax) rMax = c.r;
    if (c.g < gMin) gMin = c.g;
    if (c.g > gMax) gMax = c.g;
    if (c.b < bMin) bMin = c.b;
    if (c.b > bMax) bMax = c.b;
  }
  return { colors: items, rMin, rMax, gMin, gMax, bMin, bMax };
}

function buildGlobalPalette(
  numFrames: number,
  width: number,
  height: number,
  getFrameRgba: (frameIndex: number) => Uint8ClampedArray
): { palette: Uint8Array; usedCount: number } {
  const exactMap = new Map<number, { r: number; g: number; b: number; count: number }>();
  const bucket15 = new Map<number, { rSum: number; gSum: number; bSum: number; count: number }>();
  const totalPixels = width * height;
  const useSubsample = totalPixels > 250000;

  for (let fIdx = 0; fIdx < numFrames; fIdx++) {
    const data = getFrameRgba(fIdx);

    for (let y = 0; y < height; y++) {
      const startX = useSubsample ? ((fIdx + y) & 1) : 0;
      const stepX = useSubsample ? 2 : 1;
      for (let x = startX; x < width; x += stepX) {
        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (exactMap.size <= 257) {
          const key24 = (r << 16) | (g << 8) | b;
          const ex = exactMap.get(key24);
          if (ex) ex.count++;
          else exactMap.set(key24, { r, g, b, count: 1 });
        }
        const key15 = packColor15(r, g, b);
        const bk = bucket15.get(key15);
        if (bk) {
          bk.rSum += r;
          bk.gSum += g;
          bk.bSum += b;
          bk.count++;
        } else {
          bucket15.set(key15, { rSum: r, gSum: g, bSum: b, count: 1 });
        }
      }
    }
  }

  const palette = new Uint8Array(256 * 3);
  if (exactMap.size <= 256) {
    let idx = 0;
    for (const c of exactMap.values()) {
      palette[idx * 3] = c.r;
      palette[idx * 3 + 1] = c.g;
      palette[idx * 3 + 2] = c.b;
      idx++;
    }
    return { palette, usedCount: Math.max(1, idx) };
  }

  const histogram: Array<{ r: number; g: number; b: number; count: number }> = [];
  for (const bk of bucket15.values()) {
    histogram.push({
      r: Math.round(bk.rSum / bk.count),
      g: Math.round(bk.gSum / bk.count),
      b: Math.round(bk.bSum / bk.count),
      count: bk.count,
    });
  }

  const boxes: ColorBox[] = [buildBox(histogram)];
  while (boxes.length < 256) {
    // Pick splittable box with largest channel range * count
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < boxes.length; i++) {
      const bx = boxes[i];
      if (bx.colors.length < 2) continue;
      const span = Math.max(bx.rMax - bx.rMin, bx.gMax - bx.gMin, bx.bMax - bx.bMin);
      if (span <= 0) continue;
      const score = span * Math.log2(bx.colors.length + 1);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;

    const target = boxes.splice(bestIdx, 1)[0];
    const rSpan = target.rMax - target.rMin;
    const gSpan = target.gMax - target.gMin;
    const bSpan = target.bMax - target.bMin;

    target.colors.sort((a, b) => {
      if (rSpan >= gSpan && rSpan >= bSpan) return a.r - b.r;
      if (gSpan >= rSpan && gSpan >= bSpan) return a.g - b.g;
      return a.b - b.b;
    });

    const mid = Math.max(1, target.colors.length >> 1);
    boxes.push(buildBox(target.colors.slice(0, mid)));
    boxes.push(buildBox(target.colors.slice(mid)));
  }

  for (let i = 0; i < boxes.length && i < 256; i++) {
    let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
    for (const c of boxes[i].colors) {
      rSum += c.r * c.count;
      gSum += c.g * c.count;
      bSum += c.b * c.count;
      wSum += c.count;
    }
    const d = Math.max(1, wSum);
    palette[i * 3] = Math.round(rSum / d);
    palette[i * 3 + 1] = Math.round(gSum / d);
    palette[i * 3 + 2] = Math.round(bSum / d);
  }
  return { palette, usedCount: Math.min(256, Math.max(1, boxes.length)) };
}

function quantizeFrameIndices(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: Uint8Array,
  usedCount = 256
): Uint8Array {
  const total = width * height;
  const indices = new Uint8Array(total);
  const lookup = new Map<number, number>();
  const paletteEntries = Math.min(256, Math.max(1, usedCount));

  for (let p = 0; p < total; p++) {
    const i = p * 4;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const key = (r << 16) | (g << 8) | b;
    let cached = lookup.get(key);
    if (cached === undefined) {
      let best = 0;
      let bestDist = 0x7fffffff;
      for (let c = 0; c < paletteEntries; c++) {
        const pi = c * 3;
        const dr = r - palette[pi];
        const dg = g - palette[pi + 1];
        const db = b - palette[pi + 2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          best = c;
          if (dist === 0) break;
        }
      }
      lookup.set(key, best);
      cached = best;
    }
    indices[p] = cached;
  }
  return indices;
}

function lzwEncode(indices: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  // Compact hash table for (prefix << 8 | k) -> code
  const HASH_SIZE = 8192;
  const keys = new Int32Array(HASH_SIZE).fill(-1);
  const vals = new Int16Array(HASH_SIZE);

  const resetTable = () => {
    keys.fill(-1);
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  const BLOCK_CAP = 8192;
  const outChunks: Uint8Array[] = [];
  let curBuf = new Uint8Array(BLOCK_CAP);
  let curLen = 0;
  const pushOutByte = (b: number) => {
    if (curLen === BLOCK_CAP) {
      outChunks.push(curBuf);
      curBuf = new Uint8Array(BLOCK_CAP);
      curLen = 0;
    }
    curBuf[curLen++] = b;
  };

  let bitAcc = 0;
  let bitLen = 0;
  const subBlock = new Uint8Array(255);
  let subLen = 0;

  const flushSubBlock = () => {
    if (subLen > 0) {
      pushOutByte(subLen);
      for (let i = 0; i < subLen; i++) pushOutByte(subBlock[i]);
      subLen = 0;
    }
  };

  const writeBits = (code: number, width: number) => {
    bitAcc |= code << bitLen;
    bitLen += width;
    while (bitLen >= 8) {
      subBlock[subLen++] = bitAcc & 0xff;
      if (subLen === 255) flushSubBlock();
      bitAcc >>= 8;
      bitLen -= 8;
    }
  };

  writeBits(clearCode, codeSize);
  let prefix = indices.length > 0 ? indices[0] : 0;

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const compound = (prefix << 8) | k;
    let slot = ((compound * 2654435761) >>> 19) & (HASH_SIZE - 1);
    let found = -1;
    while (keys[slot] !== -1) {
      if (keys[slot] === compound) {
        found = vals[slot];
        break;
      }
      slot = (slot + 1) & (HASH_SIZE - 1);
    }

    if (found !== -1) {
      prefix = found;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        keys[slot] = compound;
        vals[slot] = nextCode;
        if (nextCode === (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
        nextCode++;
      } else {
        writeBits(clearCode, codeSize);
        resetTable();
      }
      prefix = k;
    }
  }

  writeBits(prefix, codeSize);
  writeBits(eoiCode, codeSize);
  if (bitLen > 0) {
    subBlock[subLen++] = bitAcc & 0xff;
  }
  flushSubBlock();
  pushOutByte(0x00); // Block terminator
  if (curLen > 0) {
    outChunks.push(curBuf.subarray(0, curLen));
  }
  let total = 0;
  for (const c of outChunks) total += c.length;
  const result = new Uint8Array(total);
  let off = 0;
  for (const c of outChunks) {
    result.set(c, off);
    off += c.length;
  }
  return result;
}

/**
 * Streaming two-pass GIF89a encoder: builds the global palette in pass 1 and quantizes/encodes
 * each frame individually in pass 2 so only one RGBA frame buffer lives in RAM at a time.
 */
export function encodeGif89aStreaming(
  numFrames: number,
  width: number,
  height: number,
  getFrameRgba: (frameIndex: number, pass: 1 | 2) => Uint8ClampedArray,
  delayMs = 50,
  onProgress?: (frameIndex: number, pass: 1 | 2) => void
): Uint8Array {
  if (numFrames <= 0) {
    throw new Error('Cannot encode GIF with zero frames');
  }
  const delayCs = Math.max(2, Math.round(delayMs / 10));
  const { palette, usedCount } = buildGlobalPalette(numFrames, width, height, (fIdx) => {
    const rgba = getFrameRgba(fIdx, 1);
    onProgress?.(fIdx, 1);
    return rgba;
  });

  const chunks: Uint8Array[] = [];
  const pushBytes = (arr: number[]) => chunks.push(new Uint8Array(arr));

  // 1. Header "GIF89a"
  pushBytes([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);

  // 2. Logical Screen Descriptor (Global Color Table, 256 colors -> packed=0xF7)
  pushBytes([
    width & 0xff, (width >> 8) & 0xff,
    height & 0xff, (height >> 8) & 0xff,
    0xf7, 0x00, 0x00,
  ]);

  // 3. Global Color Table (768 bytes)
  chunks.push(palette);

  // 4. Netscape 2.0 Application Extension (Loop = 0 infinite)
  pushBytes([
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00,
  ]);

  // 5. Each Frame (quantized & LZW-encoded one at a time)
  for (let fIdx = 0; fIdx < numFrames; fIdx++) {
    // Graphic Control Extension (disposal=2 restore background -> 0x08)
    pushBytes([
      0x21, 0xf9, 0x04,
      0x08,
      delayCs & 0xff, (delayCs >> 8) & 0xff,
      0x00, 0x00,
    ]);

    // Image Descriptor
    pushBytes([
      0x2c,
      0x00, 0x00, 0x00, 0x00,
      width & 0xff, (width >> 8) & 0xff,
      height & 0xff, (height >> 8) & 0xff,
      0x00,
    ]);

    // LZW minimum code size (8) + LZW compressed raster blocks
    pushBytes([0x08]);
    const rgba = getFrameRgba(fIdx, 2);
    const indices = quantizeFrameIndices(rgba, width, height, palette, usedCount);
    chunks.push(lzwEncode(indices, 8));
    onProgress?.(fIdx, 2);
  }

  // 6. GIF Trailer
  pushBytes([0x3b]);

  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  const output = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    output.set(c, offset);
    offset += c.length;
  }
  return output;
}

/**
 * Encodes an array of RGBA frames into a standard infinite-looping GIF89a Uint8Array.
 * `delayMs` is quantized to GIF centiseconds (1 cs = 10 ms).
 */
export function encodeGif89a(frames: GifFrameInput[], delayMs = 50): Uint8Array {
  if (!frames || frames.length === 0) {
    throw new Error('Cannot encode GIF with zero frames');
  }
  return encodeGif89aStreaming(
    frames.length,
    frames[0].width,
    frames[0].height,
    (fIdx) => frames[fIdx].rgba,
    delayMs
  );
}

