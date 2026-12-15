/**
 * Zero-dependency PNG IHDR parser, chunked base64 encoder, and Hybrid SVG wrapper.
 */

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

export function extractPngDimensions(bytes: Uint8Array): { width: number; height: number } {
  if (!bytes || bytes.length < 24) {
    throw new Error('Invalid PNG buffer: too short for IHDR chunk');
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      throw new Error('Invalid PNG buffer: missing PNG signature');
    }
  }
  // Bytes 12..15 must be ASCII 'IHDR'
  if (bytes[12] !== 0x49 || bytes[13] !== 0x48 || bytes[14] !== 0x44 || bytes[15] !== 0x52) {
    throw new Error('Invalid PNG buffer: first chunk is not IHDR');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width <= 0 || height <= 0) {
    throw new Error(`Invalid PNG dimensions: ${width}x${height}`);
  }
  return { width, height };
}

export const readPngDimensions = extractPngDimensions;

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  const CHUNK_SIZE = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    parts.push(String.fromCharCode(...slice));
  }
  return btoa(parts.join(''));
}

export function buildHybridSvgMarkup(pngBytes: Uint8Array): string {
  const { width, height } = extractPngDimensions(pngBytes);
  const b64 = uint8ArrayToBase64(pngBytes);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ` +
    `width="100%" height="100%" style="max-width: 100%; max-height: 100vh; height: auto;">` +
    `<image href="data:image/png;base64,${b64}" width="${width}" height="${height}" /></svg>`
  );
}

export function wrapPngBytesInHybridSvg(pngBytes: Uint8Array): Blob {
  const svg = buildHybridSvgMarkup(pngBytes);
  return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
}

export async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  if (typeof FileReader !== 'undefined') {
    const ab = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error || new Error('Failed to read Blob'));
      reader.readAsArrayBuffer(blob);
    });
    return new Uint8Array(ab);
  }
  throw new Error('Cannot read Blob bytes in this runtime environment');
}
