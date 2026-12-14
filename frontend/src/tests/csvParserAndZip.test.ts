import { describe, it, expect } from 'vitest';
import {
  BATCH_MAX_ROWS,
  buildSampleBatchCsv,
  escapeCsvExportCell,
  parseCsvStrict,
  sanitizeBatchFilename,
} from '../utils/csvParser';
import { computeCrc32, createStoredZip } from '../utils/localZip';

async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  const reader = new FileReader();
  const ab = await new Promise<ArrayBuffer>((resolve, reject) => {
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
  return new Uint8Array(ab);
}

describe('RFC 4180 CSV parser & formula safety boundaries', () => {
  it('parses UTF-8 BOM, CRLF, quoted commas, embedded newlines, and escaped quotes', () => {
    const csv =
      '\uFEFFData,Filename\r\n' +
      '"https://example.com/a,b","Café, ""Main"""\r\n' +
      '"Line 1\nLine 2",Straße\r\n\r\n';
    const res = parseCsvStrict(csv);
    expect(res.headers).toEqual(['Data', 'Filename']);
    expect(res.rows).toHaveLength(2);
    expect(res.rows[0].Data).toBe('https://example.com/a,b');
    expect(res.rows[0].Filename).toBe('Café, "Main"');
    expect(res.rows[1].Data).toBe('Line 1\nLine 2');
    expect(res.rows[1].Filename).toBe('Straße');
    expect(res.truncatedToLimit).toBe(false);
  });

  it('never alters or prefixes incoming QR data starting with +, -, =, or @', () => {
    const csv = [
      'Data,Filename',
      '+5511987654321,Phone_BR',
      '@brand_handle,Social_Handle',
      'https://example.com/?q=1+2,Query_Url',
    ].join('\n');
    const res = parseCsvStrict(csv);
    expect(res.rows[0].Data).toBe('+5511987654321');
    expect(res.rows[1].Data).toBe('@brand_handle');
    expect(res.rows[2].Data).toBe('https://example.com/?q=1+2');
  });

  it('caps parsed rows at BATCH_MAX_ROWS and reports total count cleanly', () => {
    const lines = ['Data,Filename'];
    for (let i = 1; i <= 55; i++) {
      lines.push(`https://example.com/${i},Row_${i}`);
    }
    const res = parseCsvStrict(lines.join('\n'));
    expect(res.rows).toHaveLength(BATCH_MAX_ROWS);
    expect(res.totalParsedRows).toBe(55);
    expect(res.truncatedToLimit).toBe(true);
  });

  it('neutralizes formula prefixes on outgoing CSV exports and Windows reserved filenames', () => {
    expect(escapeCsvExportCell('=cmd|calc')).toBe(`"'=cmd|calc"`);
    expect(escapeCsvExportCell('+55119999')).toBe(`"'+55119999"`);
    expect(sanitizeBatchFilename('../../CON.png', 0)).toBe('CON.png_qr');
    expect(sanitizeBatchFilename('NUL', 1)).toBe('NUL_qr');
    expect(sanitizeBatchFilename('Menú / Mesa 1', 2)).toBe('Menú  Mesa 1');
    expect(buildSampleBatchCsv()).toContain('Destination_URL');
  });
});

describe('createStoredZip UTF-8 binary format verification', () => {
  it('writes Bit 11 UTF-8 flags (0x0800), valid non-zero DOS date, matching CRC-32, and dedupes names', async () => {
    const p1 = new TextEncoder().encode('PNGDATA_MENU');
    const p2 = new TextEncoder().encode('PNGDATA_STRASSE');
    const p3 = new TextEncoder().encode('PNGDATA_ODEME_DUP');

    const zip = createStoredZip(
      [
        { filename: 'Menú.png', data: p1 },
        { filename: 'Straße.png', data: p2 },
        { filename: 'Menú.png', data: p3 },
      ],
      new Date(2026, 11, 14, 15, 30, 10)
    );

    const bytes = await blobToUint8Array(zip);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Local File Header 0
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint16(6, true) & 0x0800).toBe(0x0800); // UTF-8 flag bit 11
    expect(view.getUint16(10, true)).not.toBe(0); // DOS time non-zero
    expect(view.getUint16(12, true)).not.toBe(0); // DOS date non-zero
    expect(view.getUint32(14, true)).toBe(computeCrc32(p1));
    const name0Len = view.getUint16(26, true);
    const name0 = new TextDecoder().decode(bytes.slice(30, 30 + name0Len));
    expect(name0).toBe('Menú.png');
    expect(name0Len).toBe(9); // 'ú' is 2 bytes in UTF-8

    // EOCD at end (22 bytes)
    const eocdOffset = bytes.length - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(3);
    const cdOffset = view.getUint32(eocdOffset + 16, true);

    // Inspect all 3 Central Directory headers: check 0x0800 and deduplicated names
    const cdNames: string[] = [];
    let pos = cdOffset;
    for (let i = 0; i < 3; i++) {
      expect(view.getUint32(pos, true)).toBe(0x02014b50);
      expect(view.getUint16(pos + 8, true) & 0x0800).toBe(0x0800);
      const nLen = view.getUint16(pos + 28, true);
      cdNames.push(new TextDecoder().decode(bytes.slice(pos + 46, pos + 46 + nLen)));
      pos += 46 + nLen;
    }
    expect(cdNames).toEqual(['Menú.png', 'Straße.png', 'Menú_2.png']);
  });
});

