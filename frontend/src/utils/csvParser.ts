/**
 * RFC 4180 CSV parser & safe batch-export utilities.
 *
 * Security rule: NEVER modify or neutralize `=`, `+`, `-`, or `@` prefixes on incoming QR data
 * cells (which commonly begin with `+` phone codes or `@` social handles). Formula-injection
 * escaping applies strictly to outgoing CSV exports and filename sanitization.
 */

export const BATCH_MAX_ROWS = 50;

const WINDOWS_RESERVED_NAMES = new Set([
  'CON', 'PRN', 'AUX', 'NUL',
  'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9',
  'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9',
]);

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, string>[];
  totalParsedRows: number;
  truncatedToLimit: boolean;
}

/**
 * Parses CSV text per RFC 4180 (supports UTF-8 BOM, CRLF/LF/CR, quoted commas,
 * embedded newlines inside quotes, and escaped `""` quotes).
 */
export function parseCsvStrict(rawText: string): ParsedCsvResult {
  if (!rawText) {
    return { headers: [], rows: [], totalParsedRows: 0, truncatedToLimit: false };
  }

  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(field.trim());
      field = '';
      if (row.some((cell) => cell.length > 0)) {
        records.push(row);
      }
      row = [];
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      records.push(row);
    }
  }

  if (records.length < 2) {
    return { headers: [], rows: [], totalParsedRows: 0, truncatedToLimit: false };
  }

  const seenHeaders = new Map<string, number>();
  const headers = records[0].map((h, idx) => {
    const base = h || `Column_${idx + 1}`;
    const count = seenHeaders.get(base) ?? 0;
    seenHeaders.set(base, count + 1);
    return count > 0 ? `${base}_${count + 1}` : base;
  });

  const allRows: Record<string, string>[] = [];
  for (let r = 1; r < records.length; r++) {
    const cells = records[r];
    if (!cells.some((c) => c.length > 0)) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = cells[c] ?? '';
    }
    allRows.push(obj);
  }

  const totalParsedRows = allRows.length;
  return {
    headers,
    rows: allRows.slice(0, BATCH_MAX_ROWS),
    totalParsedRows,
    truncatedToLimit: totalParsedRows > BATCH_MAX_ROWS,
  };
}

/**
 * Sanitizes a user-supplied filename for safe cross-platform ZIP archives (preserving Unicode
 * characters like `ä`, `ü`, `é`, `ç`, `ş` while blocking traversal and Windows reserved names).
 */
export function sanitizeBatchFilename(rawName: string | undefined, fallbackIndex: number): string {
  const fallback = `QR_Item_${String(fallbackIndex + 1).padStart(3, '0')}`;
  if (!rawName || typeof rawName !== 'string') return fallback;

  let cleaned = rawName
    .replace(/[\\/*?:"<>|\x00-\x1f]/g, '')
    .replace(/\.\./g, '')
    .trim()
    .replace(/^\.+|\.+$/g, '');

  if (!cleaned) return fallback;
  if (cleaned.length > 64) {
    cleaned = cleaned.slice(0, 64).trim();
  }
  const stemUpper = cleaned.split('.')[0].toUpperCase();
  if (WINDOWS_RESERVED_NAMES.has(stemUpper)) {
    cleaned = `${cleaned}_qr`;
  }
  return cleaned || fallback;
}

/**
 * Neutralizes spreadsheet formula triggers ONLY for outgoing CSV files.
 */
export function escapeCsvExportCell(value: string): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildSampleBatchCsv(): string {
  const rows = [
    ['Destination_URL', 'Filename'],
    ['https://example.com/menu', 'Menu_QR'],
    ['https://example.com/wifi', 'Guest_WiFi'],
    ['https://example.com/promo?utm_source=flyer', 'Spring_Promo'],
  ];
  return rows.map((r) => r.map(escapeCsvExportCell).join(',')).join('\r\n');
}

