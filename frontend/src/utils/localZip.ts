/**
 * Lightweight zero-dependency browser ZIP builder (STORE / Method 0) with strict UTF-8 filename
 * support (`General Purpose Bit Flag 0x0800`) and valid DOS timestamps.
 * Ideal for packaging pre-compressed PNG QR codes client-side without external libraries.
 */

export interface ZipEntryInput {
  /** Base filename with extension (e.g. "Straße_01.png"); duplicates are auto-disambiguated. */
  filename: string;
  data: Uint8Array;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function encodeDosDateTime(date: Date = new Date()): { dosTime: number; dosDate: number } {
  const year = Math.min(2107, Math.max(1980, date.getFullYear()));
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

function splitExt(filename: string): { stem: string; ext: string } {
  const trimmed = filename.trim() || 'QR_Item.png';
  const dot = trimmed.lastIndexOf('.');
  if (dot <= 0) {
    return { stem: trimmed, ext: '' };
  }
  return { stem: trimmed.slice(0, dot), ext: trimmed.slice(dot) };
}

/**
 * Create a standard PKZIP archive containing uncompressed (`STORE`) entries with Bit 11 (`0x0800`)
 * UTF-8 filename encoding set in both Local File Headers and Central Directory Headers.
 */
export function createStoredZip(entries: ZipEntryInput[], date: Date = new Date()): Blob {
  if (entries.length > 65535) {
    throw new Error('ZIP entry count exceeds 65535 limit.');
  }

  const encoder = new TextEncoder();
  const { dosTime, dosDate } = encodeDosDateTime(date);
  const UTF8_FLAG = 0x0800;

  interface PreparedEntry {
    nameBytes: Uint8Array;
    data: Uint8Array;
    crc: number;
    localHeaderOffset: number;
  }

  const seenNames = new Map<string, number>();
  const prepared: PreparedEntry[] = [];
  let offset = 0;

  for (const entry of entries) {
    const rawName = entry.filename || 'QR_Item.png';
    const { stem, ext } = splitExt(rawName);
    let candidate = `${stem}${ext}`;
    let lower = candidate.toLowerCase();
    const prev = seenNames.get(lower) ?? 0;
    if (prev > 0) {
      let counter = prev + 1;
      while (seenNames.has(`${stem}_${counter}${ext}`.toLowerCase())) {
        counter++;
      }
      candidate = `${stem}_${counter}${ext}`;
      lower = candidate.toLowerCase();
      seenNames.set(`${stem}${ext}`.toLowerCase(), counter);
      seenNames.set(lower, 1);
    } else {
      seenNames.set(lower, 1);
    }

    const nameBytes = encoder.encode(candidate);
    const crc = computeCrc32(entry.data);
    prepared.push({
      nameBytes,
      data: entry.data,
      crc,
      localHeaderOffset: offset,
    });
    offset += 30 + nameBytes.length + entry.data.length;
  }

  const centralDirOffset = offset;
  let centralDirSize = 0;
  for (const p of prepared) {
    centralDirSize += 46 + p.nameBytes.length;
  }

  const totalSize = centralDirOffset + centralDirSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  // 1. Local File Headers + File Data
  for (const p of prepared) {
    let pos = p.localHeaderOffset;
    view.setUint32(pos, 0x04034b50, true); pos += 4; // Local file header signature
    view.setUint16(pos, 20, true); pos += 2;         // Version needed to extract (2.0)
    view.setUint16(pos, UTF8_FLAG, true); pos += 2;  // Bit 11: UTF-8 filename encoding
    view.setUint16(pos, 0, true); pos += 2;          // Compression method: 0 (STORE)
    view.setUint16(pos, dosTime, true); pos += 2;    // Last mod file time
    view.setUint16(pos, dosDate, true); pos += 2;    // Last mod file date
    view.setUint32(pos, p.crc, true); pos += 4;      // CRC-32
    view.setUint32(pos, p.data.length, true); pos += 4; // Compressed size
    view.setUint32(pos, p.data.length, true); pos += 4; // Uncompressed size
    view.setUint16(pos, p.nameBytes.length, true); pos += 2; // File name length (UTF-8 bytes)
    view.setUint16(pos, 0, true); pos += 2;          // Extra field length
    out.set(p.nameBytes, pos); pos += p.nameBytes.length;
    out.set(p.data, pos);
  }

  // 2. Central Directory Headers
  let cdPos = centralDirOffset;
  for (const p of prepared) {
    view.setUint32(cdPos, 0x02014b50, true); cdPos += 4; // Central directory signature
    view.setUint16(cdPos, 0x0314, true); cdPos += 2;     // Version made by (UNIX / 2.0)
    view.setUint16(cdPos, 20, true); cdPos += 2;         // Version needed (2.0)
    view.setUint16(cdPos, UTF8_FLAG, true); cdPos += 2;  // Bit 11: UTF-8 filename encoding
    view.setUint16(cdPos, 0, true); cdPos += 2;          // Compression method: 0 (STORE)
    view.setUint16(cdPos, dosTime, true); cdPos += 2;    // Last mod file time
    view.setUint16(cdPos, dosDate, true); cdPos += 2;    // Last mod file date
    view.setUint32(cdPos, p.crc, true); cdPos += 4;      // CRC-32
    view.setUint32(cdPos, p.data.length, true); cdPos += 4; // Compressed size
    view.setUint32(cdPos, p.data.length, true); cdPos += 4; // Uncompressed size
    view.setUint16(cdPos, p.nameBytes.length, true); cdPos += 2; // File name length
    view.setUint16(cdPos, 0, true); cdPos += 2;          // Extra field length
    view.setUint16(cdPos, 0, true); cdPos += 2;          // File comment length
    view.setUint16(cdPos, 0, true); cdPos += 2;          // Disk number start
    view.setUint16(cdPos, 0, true); cdPos += 2;          // Internal file attributes
    view.setUint32(cdPos, 0, true); cdPos += 4;          // External file attributes
    view.setUint32(cdPos, p.localHeaderOffset, true); cdPos += 4; // Relative offset
    out.set(p.nameBytes, cdPos); cdPos += p.nameBytes.length;
  }

  // 3. End of Central Directory Record (EOCD)
  view.setUint32(cdPos, 0x06054b50, true); cdPos += 4;
  view.setUint16(cdPos, 0, true); cdPos += 2;
  view.setUint16(cdPos, 0, true); cdPos += 2;
  view.setUint16(cdPos, prepared.length, true); cdPos += 2;
  view.setUint16(cdPos, prepared.length, true); cdPos += 2;
  view.setUint32(cdPos, centralDirSize, true); cdPos += 4;
  view.setUint32(cdPos, centralDirOffset, true); cdPos += 4;
  view.setUint16(cdPos, 0, true);

  return new Blob([out], { type: 'application/zip' });
}

