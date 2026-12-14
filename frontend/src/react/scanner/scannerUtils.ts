import { generateQRMatrix } from '@/engines/clientQR/qrMatrix';
import {
  splitUnescaped,
  unescapeIcalText,
  unescapeVCardField,
} from '@/utils/qrPayloadEncoding';

// Pure business logic, type definitions, URL safety evaluator, and QR parsers
// Separated from React JSX components for high-speed testing and clean modularity.

export type ParsedQRType = 'url' | 'whatsapp' | 'wifi' | 'vcard' | 'email' | 'phone' | 'sms' | 'geo' | 'event' | 'otpauth' | 'payment' | 'barcode' | 'text';

export interface DetectedCode {
  rawValue: string;
  format: string;
  page?: number;
}

export interface ScanCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface URLSafetyReport {
  status: 'safe' | 'warning' | 'caution';
  badgeColor: string;
  badgeLabelKey: string;
  badgeLabel: string;
  reasons: string[];
  reasonKeys: string[];
  isShortener?: boolean;
}

const SHORTENER_DOMAINS = [
  'bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'is.gd', 'cutt.ly', 'shorturl.at', 'ow.ly',
  'goo.gl', 'lnkd.in', 'buff.ly', 'rebrand.ly', 'short.io', 'tiny.cc', 'v.gd',
  'qr.ae', 'qrfy.io', 'qrco.de'
];

export function evaluateURLSafety(urlStr: string): URLSafetyReport {
  const reasons: string[] = [];
  const reasonKeys: string[] = [];

  try {
    const parsed = new URL(urlStr);
    const hostname = parsed.hostname.toLowerCase();
    const isHttps = parsed.protocol === 'https:';
    const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) || /^\[[0-9a-fA-F:]+\]$/.test(hostname);
    const isShortener = SHORTENER_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`));
    const hasUserinfo = Boolean(parsed.username || parsed.password);
    const isPunycode = hostname.split('.').some((label) => label.startsWith('xn--'));
    const isExecutable = /\.(apk|exe|msi|dmg|bat|ps1|scr)$/i.test(parsed.pathname);
    const hasUnusualPort = Boolean(parsed.port && !['80', '443'].includes(parsed.port));

    if (!isHttps) {
      reasons.push('Unencrypted HTTP connection');
      reasonKeys.push('scanner.safety.unencryptedHttp');
    }
    if (isIP) {
      reasons.push('Direct IP address');
      reasonKeys.push('scanner.safety.directIp');
    }
    if (hasUserinfo) {
      reasons.push('Embedded credentials or misleading @ address');
      reasonKeys.push('scanner.safety.userinfoCreds');
    }
    if (isExecutable) {
      reasons.push('Direct executable or installer download');
      reasonKeys.push('scanner.safety.executableDownload');
    }
    if (isShortener) {
      reasons.push('Hidden destination (URL shortener)');
      reasonKeys.push('scanner.safety.hiddenShortener');
    }
    if (isPunycode) {
      reasons.push('Internationalized Punycode domain (xn--)');
      reasonKeys.push('scanner.safety.punycodeDomain');
    }
    if (hasUnusualPort) {
      reasons.push('Non-standard network port');
      reasonKeys.push('scanner.safety.nonStandardPort');
    }

    if (isIP || hasUserinfo || isExecutable || (!isHttps && isShortener)) {
      return {
        status: 'caution',
        badgeColor: 'bg-red-500/10 text-red-600 border-red-500/20',
        badgeLabelKey: 'scanner.safety.cautionUnverified',
        badgeLabel: 'Caution: Unverified',
        reasons,
        reasonKeys,
        isShortener
      };
    }
    if (!isHttps || isShortener || isPunycode || hasUnusualPort) {
      return {
        status: 'warning',
        badgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
        badgeLabelKey: isShortener ? 'scanner.safety.urlShortener' : 'scanner.safety.httpUnencrypted',
        badgeLabel: isShortener ? 'URL Shortener' : 'HTTP Unencrypted',
        reasons,
        reasonKeys,
        isShortener
      };
    }
    return {
      status: 'safe',
      badgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      badgeLabelKey: 'scanner.safety.secureHttps',
      badgeLabel: 'Secure HTTPS',
      reasons: ['Verified SSL/TLS connection'],
      reasonKeys: ['scanner.safety.verifiedSsl'],
      isShortener: false
    };
  } catch {
    return {
      status: 'safe',
      badgeColor: 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20',
      badgeLabelKey: 'scanner.safety.textContent',
      badgeLabel: 'Text Content',
      reasons: [],
      reasonKeys: [],
      isShortener: false
    };
  }
}

export interface ParsedQRData {
  type: ParsedQRType;
  title: string;
  raw: string;
  format?: string;
  url?: string;
  domain?: string;
  isHttps?: boolean;
  safety?: URLSafetyReport;
  gs1?: {
    gtin: string;
    lot?: string;
    serial?: string;
    expiryDate?: string;
  };
  whatsapp?: {
    phone: string;
    message?: string;
    chatUrl: string;
  };
  wifi?: {
    ssid: string;
    password?: string;
    authType: string;
    hidden?: boolean;
  };
  vcard?: {
    name?: string;
    phone?: string;
    email?: string;
    org?: string;
    title?: string;
    url?: string;
    address?: string;
    notes?: string;
  };
  email?: {
    to: string;
    subject?: string;
    body?: string;
  };
  phone?: {
    number: string;
  };
  sms?: {
    number: string;
    message?: string;
  };
  geo?: {
    lat: string;
    lng: string;
    mapsUrl: string;
  };
  event?: {
    summary: string;
    location?: string;
    description?: string;
    dtstart?: string;
    dtend?: string;
  };
  otpauth?: {
    method: 'totp' | 'hotp';
    label: string;
    issuer?: string;
    account?: string;
    secret: string;
    algorithm?: string;
    digits?: string;
    period?: string;
  };
  payment?: {
    scheme: 'upi' | 'bitcoin' | 'ethereum' | 'emvco' | 'epc' | 'swiss';
    recipient: string;
    name?: string;
    amount?: string;
    currency?: string;
    note?: string;
  };
  isJson?: boolean;
  formattedJson?: string;
  barcode?: {
    code: string;
    format: string;
    searchUrl: string;
  };
}

/**
 * Serializes parsed vCard / MeCard data to standard RFC 2426 vCard 3.0 format for .vcf download.
 */
export function serializeToVCard(vcard?: ParsedQRData['vcard']): string {
  if (!vcard) return '';
  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];
  if (vcard.name) {
    lines.push(`FN:${vcard.name}`);
    lines.push(`N:;${vcard.name};;;`);
  }
  if (vcard.org) lines.push(`ORG:${vcard.org}`);
  if (vcard.title) lines.push(`TITLE:${vcard.title}`);
  if (vcard.phone) lines.push(`TEL;TYPE=CELL:${vcard.phone}`);
  if (vcard.email) lines.push(`EMAIL:${vcard.email}`);
  if (vcard.url) lines.push(`URL:${vcard.url}`);
  if (vcard.address) lines.push(`ADR:;;${vcard.address};;;;`);
  if (vcard.notes) lines.push(`NOTE:${vcard.notes}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export interface ScanHistoryItem {
  id: string;
  raw: string;
  type: ParsedQRType;
  title: string;
  timestamp: number;
  format?: string;
  isJson?: boolean;
}

const ISO_CURRENCY_MAP: Record<string, string> = {
  '036': 'AUD',
  '124': 'CAD',
  '156': 'CNY',
  '356': 'INR',
  '360': 'IDR',
  '392': 'JPY',
  '410': 'KRW',
  '458': 'MYR',
  '608': 'PHP',
  '682': 'SAR',
  '702': 'SGD',
  '704': 'VND',
  '756': 'CHF',
  '764': 'THB',
  '784': 'AED',
  '826': 'GBP',
  '840': 'USD',
  '949': 'TRY',
  '978': 'EUR',
  '986': 'BRL'
};

function parseTlvMap(raw: string): Record<string, string> | null {
  const tags: Record<string, string> = {};
  let offset = 0;
  while (offset < raw.length) {
    if (offset + 4 > raw.length) return null;
    const tag = raw.slice(offset, offset + 2);
    const lenStr = raw.slice(offset + 2, offset + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) return null;
    const len = Number(lenStr);
    if (offset + 4 + len > raw.length) return null;
    tags[tag] = raw.slice(offset + 4, offset + 4 + len);
    offset += 4 + len;
  }
  return offset === raw.length ? tags : null;
}

function parseEmvCoPayment(raw: string): ParsedQRData['payment'] | null {
  if (!raw.startsWith('000201')) return null;
  const tags = parseTlvMap(raw);
  if (!tags || (!tags['59'] && !tags['53'])) {
    return null;
  }

  const name = tags['59']?.trim() || undefined;
  const city = tags['60']?.trim();
  const country = tags['58']?.trim();
  const currencyCode = tags['53']?.trim();
  const currency = currencyCode ? (ISO_CURRENCY_MAP[currencyCode] || currencyCode) : undefined;
  const amount = tags['54']?.trim() || undefined;
  const mcc = tags['52']?.trim();

  // Extract BCB Pix Account Info (Tag 26) and TXID (Tag 62 -> Subtag 05) when present
  const tag26 = tags['26'] ? parseTlvMap(tags['26']) : null;
  const isPix = Boolean(tag26 && tag26['00']?.toLowerCase() === 'br.gov.bcb.pix');
  const pixKey = isPix ? tag26?.['01']?.trim() : undefined;
  const pixDesc = isPix ? tag26?.['02']?.trim() : undefined;
  const tag62 = tags['62'] ? parseTlvMap(tags['62']) : null;
  const txid = tag62?.['05']?.trim();

  const recipientParts = [city, country].filter(Boolean);
  const noteParts = [
    pixKey ? `Pix: ${pixKey}` : undefined,
    pixDesc,
    txid && txid !== '***' ? `TXID ${txid}` : undefined,
    !isPix && mcc ? `MCC ${mcc}` : undefined,
  ].filter(Boolean);

  return {
    scheme: 'emvco',
    recipient: recipientParts.length > 0 ? recipientParts.join(', ') : (pixKey || name || 'EMVCo Merchant'),
    name,
    amount,
    currency,
    note: noteParts.length > 0 ? noteParts.join(' · ') : undefined,
  };
}

function parseEpcGiroCode(raw: string): ParsedQRData['payment'] | null {
  const lines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 7) return null;
  if (lines[0]?.trim() !== 'BCD') return null;
  if (!['001', '002'].includes(lines[1]?.trim() || '')) return null;
  if (lines[3]?.trim() !== 'SCT') return null;

  const bic = lines[4]?.trim();
  const name = lines[5]?.trim() || undefined;
  const iban = lines[6]?.trim();
  if (!iban || !/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/i.test(iban.replace(/\s+/g, ''))) return null;

  const rawAmount = lines[7]?.trim() || '';
  const amtMatch = rawAmount.match(/^([A-Z]{3})\s*([\d.,]+)$/i);
  const currency = amtMatch ? amtMatch[1].toUpperCase() : 'EUR';
  const amount = amtMatch ? amtMatch[2].replace(',', '.') : undefined;
  const note = (lines[10] || lines[9] || (bic ? `BIC: ${bic}` : '')).trim() || undefined;

  return {
    scheme: 'epc',
    recipient: iban,
    name,
    amount,
    currency,
    note
  };
}

function parseSwissQrBill(raw: string): ParsedQRData['payment'] | null {
  const lines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 21) return null;
  if (lines[0]?.trim() !== 'SPC' || lines[1]?.trim() !== '0200') return null;

  const iban = lines[3]?.trim();
  if (!iban || !/^(CH|LI)\d{2}[A-Z0-9]{10,25}$/i.test(iban.replace(/\s+/g, ''))) return null;

  const creditorName = lines[5]?.trim() || undefined;
  const rawAmount = lines[18]?.trim() || '';
  const amount = rawAmount && /^[\d.,]+$/.test(rawAmount) ? rawAmount.replace(',', '.') : undefined;
  const currency = (lines[19]?.trim() || 'CHF').toUpperCase();
  const reference = lines[28]?.trim();
  const extraInfo = lines[29]?.trim();
  const note = [extraInfo, reference].filter(Boolean).join(' · ') || undefined;

  return {
    scheme: 'swiss',
    recipient: iban,
    name: creditorName,
    amount,
    currency,
    note
  };
}

function sanitizeCsvCell(val: string): string {
  const str = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Serializes scan history items to RFC 4180 CSV with formula-injection neutralization.
 */
export function serializeHistoryToCsv(items: ScanHistoryItem[]): string {
  const header = 'Timestamp,Type,Format,Title,Payload';
  const rows = items.map((item) => {
    const iso = new Date(item.timestamp || Date.now()).toISOString();
    const tag = getHistoryTagLabel(item.type, item.format, item.isJson);
    return [
      sanitizeCsvCell(iso),
      sanitizeCsvCell(item.type),
      sanitizeCsvCell(tag),
      sanitizeCsvCell(item.title),
      sanitizeCsvCell(item.raw)
    ].join(',');
  });
  return [header, ...rows].join('\r\n');
}

/**
 * Serializes scan history items to a plain line-delimited text log.
 */
export function serializeHistoryToTxt(items: ScanHistoryItem[]): string {
  return items
    .map((item) => {
      const iso = new Date(item.timestamp || Date.now()).toISOString();
      const tag = getHistoryTagLabel(item.type, item.format, item.isJson);
      return `[${iso}] [${tag}] ${item.raw}`;
    })
    .join('\r\n');
}

const FORMAT_NORMALIZE_MAP: Record<string, string> = {
  QR_CODE: 'QR_CODE',
  QRCODE: 'QR_CODE',
  EAN_13: 'EAN_13',
  EAN13: 'EAN_13',
  EAN_8: 'EAN_8',
  EAN8: 'EAN_8',
  UPC_A: 'UPC_A',
  UPCA: 'UPC_A',
  UPC_E: 'UPC_E',
  UPCE: 'UPC_E',
  CODE_128: 'CODE_128',
  CODE128: 'CODE_128',
  CODE_39: 'CODE_39',
  CODE39: 'CODE_39',
  CODE_93: 'CODE_93',
  CODE93: 'CODE_93',
  ITF: 'ITF',
  I25: 'ITF',
  CODABAR: 'CODABAR',
  DATA_MATRIX: 'DATA_MATRIX',
  DATAMATRIX: 'DATA_MATRIX',
  AZTEC: 'AZTEC',
  PDF_417: 'PDF_417',
  PDF417: 'PDF_417'
};

const FORMAT_DISPLAY_MAP: Record<string, string> = {
  QR_CODE: 'QR Code',
  EAN_13: 'EAN-13',
  EAN_8: 'EAN-8',
  UPC_A: 'UPC-A',
  UPC_E: 'UPC-E',
  CODE_128: 'Code 128',
  CODE_39: 'Code 39',
  CODE_93: 'Code 93',
  ITF: 'ITF-14',
  CODABAR: 'Codabar',
  DATA_MATRIX: 'Data Matrix',
  AZTEC: 'Aztec',
  PDF_417: 'PDF417'
};

const BARCODE_SYMBOLOGIES = new Set([
  'CODE_128',
  'CODE_39',
  'CODE_93',
  'ITF',
  'CODABAR',
  'EAN_13',
  'EAN_8',
  'UPC_A',
  'UPC_E',
  'DATA_MATRIX',
  'AZTEC',
  'PDF_417'
]);

/**
 * Normalizes barcode and 2D symbology identifiers across BarcodeDetector, ZXing, and pyzbar.
 */
export function normalizeBarcodeFormat(format?: string | null): string | undefined {
  if (!format) return undefined;
  const key = format.trim().toUpperCase().replace(/-/g, '_');
  return FORMAT_NORMALIZE_MAP[key] || key;
}

/**
 * Maps internal symbology identifiers to compact display labels.
 */
export function formatBarcodeLabel(format?: string | null): string {
  const normalized = normalizeBarcodeFormat(format);
  if (!normalized) return 'QR Code';
  return FORMAT_DISPLAY_MAP[normalized] || format!.trim();
}

/**
 * Formats ICS/ISO date strings (e.g. 20260901T090000Z) into human-readable timestamps.
 */
export function formatICSDate(rawDate?: string, locale: string = 'en'): string {
  if (!rawDate) return '';
  const cleaned = rawDate.trim();
  const compactMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/i);
  if (compactMatch) {
    const [, y, m, d, hh, mm, ss, z] = compactMatch;
    if (!hh) {
      const dateOnly = new Date(Number(y), Number(m) - 1, Number(d));
      if (!Number.isNaN(dateOnly.getTime())) {
        try {
          return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(dateOnly);
        } catch {
          return cleaned;
        }
      }
    }
    const iso = z
      ? `${y}-${m}-${d}T${hh}:${mm}:${ss}Z`
      : `${y}-${m}-${d}T${hh}:${mm}:${ss}`;
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) {
      try {
        return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(dt);
      } catch {
        return cleaned;
      }
    }
  }
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(parsed);
    } catch {
      return cleaned;
    }
  }
  return cleaned;
}

const STUDIO_DIRECT_TYPES = new Set([
  'url',
  'text',
  'phone',
  'sms',
  'whatsapp',
  'email',
  'vcard',
  'wifi',
  'location',
  'event',
  'upi',
  'crypto'
]);

/**
 * Maps decoded QR scanner payload metadata onto the matching Studio ContentType.
 */
export function mapParsedToStudioType(
  parsedType?: ParsedQRType,
  paymentScheme?: string
): string | undefined {
  if (!parsedType) return undefined;
  switch (parsedType) {
    case 'url':
    case 'whatsapp':
    case 'wifi':
    case 'vcard':
    case 'email':
    case 'phone':
    case 'sms':
    case 'event':
      return parsedType;
    case 'geo':
      return 'location';
    case 'payment':
      if (paymentScheme === 'upi') return 'upi';
      if (paymentScheme === 'bitcoin' || paymentScheme === 'ethereum') return 'crypto';
      return undefined;
    default:
      return undefined;
  }
}

/**
 * Infers the appropriate Studio ContentType from a raw query payload (?text= / ?type=).
 */
export function inferStudioContentType(queryText: string, explicitType?: string | null): string {
  if (explicitType && STUDIO_DIRECT_TYPES.has(explicitType)) {
    return explicitType;
  }
  const trimmed = queryText.trim();
  if (/^WIFI:/i.test(trimmed)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(trimmed)) return 'vcard';
  if (/^BEGIN:(?:VCALENDAR|VEVENT)/i.test(trimmed)) return 'event';
  if (/^(mailto:|MATMSG:)/i.test(trimmed)) return 'email';
  if (/^tel:/i.test(trimmed)) return 'phone';
  if (/^(smsto:|sms:)/i.test(trimmed)) return 'sms';
  if (/^geo:/i.test(trimmed) || /^https?:\/\/(maps\.google\.com|(?:www\.)?google\.com\/maps)/i.test(trimmed)) {
    return 'location';
  }
  if (/^(whatsapp:\/\/|https?:\/\/(?:wa\.me\/|api\.whatsapp\.com\/send))/i.test(trimmed)) {
    return 'whatsapp';
  }
  if (/^upi:\/\/pay\b/i.test(trimmed)) return 'upi';
  if (/^(bitcoin|ethereum|litecoin):/i.test(trimmed)) return 'crypto';
  if (/^https?:\/\//i.test(trimmed)) return 'url';
  return 'text';
}

// Generate localized creator studio URL preserving active language route and optional content type
export function getCreatorUrl(
  rawText?: string | null,
  locale: string = 'en',
  parsedType?: ParsedQRType,
  paymentScheme?: string
): string {
  if (!rawText) return locale && locale !== 'en' ? `/${locale}/` : '/';
  const prefix = locale && locale !== 'en' ? `/${locale}` : '';
  const studioType = mapParsedToStudioType(parsedType, paymentScheme);
  const typeParam = studioType ? `&type=${encodeURIComponent(studioType)}` : '';
  return `${prefix}/?text=${encodeURIComponent(rawText)}${typeParam}`;
}

// Parse scanned QR raw text into structured typed format with escape support
export function parseQRContent(rawText: string, detectedFormat?: string): ParsedQRData {
  const raw = rawText.trim();
  const normalizedFormat = normalizeBarcodeFormat(detectedFormat);

  // 0. WhatsApp Format: wa.me, api.whatsapp.com, or whatsapp://
  if (raw.includes('wa.me/') || raw.includes('api.whatsapp.com/send') || raw.startsWith('whatsapp://')) {
    let phone = '';
    let message = '';
    try {
      const normalizedUrl = raw.startsWith('whatsapp://') ? raw.replace('whatsapp://', 'https://') : raw;
      const waUrl = new URL(normalizedUrl);
      if (waUrl.hostname.includes('wa.me')) {
        phone = waUrl.pathname.replace(/^\//, '').split('?')[0];
        message = waUrl.searchParams.get('text') || '';
      } else {
        phone = waUrl.searchParams.get('phone') || '';
        message = waUrl.searchParams.get('text') || '';
      }
    } catch {
      phone = raw.replace(/[^0-9+]/g, '');
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const chatUrl = `https://wa.me/${cleanPhone}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
    return {
      type: 'whatsapp',
      title: phone ? `WhatsApp: ${phone}` : 'WhatsApp',
      raw,
      whatsapp: { phone, message, chatUrl }
    };
  }

  // 1. WiFi Format: WIFI:S:MySSID;T:WPA;P:MyPassword;H:false;;
  // Supports escaped characters: \; \: \, \\
  if (raw.startsWith('WIFI:') || raw.startsWith('wifi:')) {
    const getField = (tag: string) => {
      const match = raw.match(new RegExp(`${tag}:((?:[^;\\\\]|\\\\.)*)`));
      if (!match) return '';
      const val = match[1].replace(/\\([;:,\\])/g, '$1');
      return val.replace(/^"(.*)"$/, '$1');
    };
    const ssid = getField('S') || '';
    const password = getField('P');
    const authType = getField('T') || 'WPA';
    const hidden = getField('H') === 'true';

    return {
      type: 'wifi',
      title: ssid ? `WiFi: ${ssid}` : 'WiFi',
      raw,
      wifi: { ssid, password, authType, hidden }
    };
  }

  // 2. vCard Format: BEGIN:VCARD ... END:VCARD
  if (raw.includes('BEGIN:VCARD')) {
    // Unfold RFC 6350 / RFC 2426 continuation lines
    const unfolded = raw.replace(/\r?\n[ \t]/g, '');
    const lines = unfolded.split(/\r\n|\r|\n/);
    let name = '';
    let phone = '';
    let email = '';
    let org = '';
    let title = '';
    let url = '';
    let address = '';
    let notes = '';

    for (const line of lines) {
      if (line.startsWith('FN:')) name = unescapeVCardField(line.substring(3).trim());
      else if (!name && line.startsWith('N:')) {
        const parts = splitUnescaped(line.substring(2), ';').map(unescapeVCardField);
        name = parts.filter(Boolean).reverse().join(' ').trim();
      } else if (line.match(/^TEL(;[^:]+)?:/i)) {
        if (!phone) phone = unescapeVCardField(line.substring(line.indexOf(':') + 1).trim());
      } else if (line.match(/^EMAIL(;[^:]+)?:/i)) {
        if (!email) email = unescapeVCardField(line.substring(line.indexOf(':') + 1).trim());
      } else if (line.startsWith('ORG:')) {
        org = splitUnescaped(line.substring(4), ';').map(unescapeVCardField).join(' ').trim();
      } else if (line.startsWith('TITLE:')) {
        title = unescapeVCardField(line.substring(6).trim());
      } else if (line.startsWith('URL:')) {
        url = line.substring(4).trim();
      } else if (line.match(/^ADR(;[^:]+)?:/i)) {
        address = splitUnescaped(line.substring(line.indexOf(':') + 1), ';').map(unescapeVCardField).filter(Boolean).join(', ').trim();
      } else if (line.startsWith('NOTE:')) {
        notes = unescapeVCardField(line.substring(5).trim());
      }
    }

    return {
      type: 'vcard',
      title: name ? `Contact: ${name}` : 'Contact Card (vCard)',
      raw,
      vcard: { name, phone, email, org, title, url, address, notes }
    };
  }

  // 2b. MeCard Format: MECARD:N:...;TEL:...;;
  if (raw.startsWith('MECARD:') || raw.startsWith('mecard:')) {
    const getMeCardField = (tag: string) => {
      const match = raw.match(new RegExp(`${tag}:((?:[^;\\\\]|\\\\.)*)`, 'i'));
      if (!match) return '';
      return match[1].replace(/\\([;:,\\])/g, '$1').trim();
    };
    const rawName = getMeCardField('N');
    const nameParts = rawName.split(',');
    const name = nameParts.length > 1
      ? `${nameParts[1].trim()} ${nameParts[0].trim()}`.trim()
      : rawName;
    const phone = getMeCardField('TEL');
    const email = getMeCardField('EMAIL');
    const url = getMeCardField('URL');
    const address = getMeCardField('ADR');
    const notes = getMeCardField('NOTE');
    const org = getMeCardField('ORG');

    return {
      type: 'vcard',
      title: name ? `Contact: ${name}` : 'Contact Card (MeCard)',
      raw,
      vcard: { name, phone, email, org, url, address, notes }
    };
  }

  // 3. Email format: mailto:... or MATMSG:...
  if (raw.startsWith('mailto:') || raw.startsWith('MAILTO:')) {
    try {
      const emailUrl = new URL(raw);
      const to = emailUrl.pathname;
      const subject = emailUrl.searchParams.get('subject') || undefined;
      const body = emailUrl.searchParams.get('body') || undefined;
      return {
        type: 'email',
        title: `Email to ${to}`,
        raw,
        email: { to, subject, body }
      };
    } catch (e) {
      const to = raw.replace(/^mailto:/i, '').split('?')[0];
      return {
        type: 'email',
        title: `Email to ${to}`,
        raw,
        email: { to }
      };
    }
  }
  if (raw.startsWith('MATMSG:')) {
    const to = raw.match(/TO:([^;]+)/)?.[1] || '';
    const subject = raw.match(/SUB:([^;]+)/)?.[1];
    const body = raw.match(/BODY:([^;]+)/)?.[1];
    return {
      type: 'email',
      title: `Email to ${to}`,
      raw,
      email: { to, subject, body }
    };
  }

  // 4. Phone format: tel:...
  if (raw.startsWith('tel:') || raw.startsWith('TEL:')) {
    const number = raw.substring(4).trim();
    return {
      type: 'phone',
      title: `Phone: ${number}`,
      raw,
      phone: { number }
    };
  }

  // 5. SMS format: smsto:... or sms:...
  if (raw.startsWith('smsto:') || raw.startsWith('SMSTO:') || raw.startsWith('sms:') || raw.startsWith('SMS:')) {
    const parts = raw.substring(raw.indexOf(':') + 1).split(':');
    const number = parts[0] || '';
    const message = parts.slice(1).join(':');
    return {
      type: 'sms',
      title: `SMS to ${number}`,
      raw,
      sms: { number, message }
    };
  }

  // 6. Geo format: geo:lat,lng or Google Maps URL
  if (raw.startsWith('geo:') || (raw.startsWith('http') && (raw.includes('maps.google.com') || raw.includes('google.com/maps') || raw.includes('goo.gl/maps') || raw.includes('maps.app.goo.gl')))) {
    let lat = '';
    let lng = '';
    let mapsUrl = raw;
    if (raw.startsWith('geo:')) {
      const coords = raw.substring(4).split('?')[0].split(',');
      lat = coords[0]?.trim() || '';
      lng = coords[1]?.trim() || '';
      mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    } else {
      const qMatch = raw.match(/[?&]q=([-\d.]+),([-\d.]+)/);
      const atMatch = raw.match(/@([-\d.]+),([-\d.]+)/);
      if (qMatch) {
        lat = qMatch[1];
        lng = qMatch[2];
      } else if (atMatch) {
        lat = atMatch[1];
        lng = atMatch[2];
      }
    }
    return {
      type: 'geo',
      title: lat && lng ? `Location: ${lat}, ${lng}` : 'Google Maps Location',
      raw,
      geo: { lat, lng, mapsUrl }
    };
  }

  // 7. Event format: BEGIN:VCALENDAR / BEGIN:VEVENT ... END:VEVENT
  if (raw.includes('BEGIN:VEVENT')) {
    const unfoldedEvent = raw.replace(/\r?\n[ \t]/g, '');
    const summaryRaw = unfoldedEvent.match(/^SUMMARY(?:;[^:]*)?:([^\r\n]+)/mi)?.[1];
    const locationRaw = unfoldedEvent.match(/^LOCATION(?:;[^:]*)?:([^\r\n]+)/mi)?.[1];
    const descriptionRaw = unfoldedEvent.match(/^DESCRIPTION(?:;[^:]*)?:([^\r\n]+)/mi)?.[1];
    const dtstart = unfoldedEvent.match(/^DTSTART(?:;[^:]*)?:([^\r\n]+)/mi)?.[1]?.trim();
    const dtend = unfoldedEvent.match(/^DTEND(?:;[^:]*)?:([^\r\n]+)/mi)?.[1]?.trim();
    const summary = summaryRaw ? unescapeIcalText(summaryRaw) : 'Calendar Event';
    const location = locationRaw ? unescapeIcalText(locationRaw) : undefined;
    const description = descriptionRaw ? unescapeIcalText(descriptionRaw) : undefined;
    return {
      type: 'event',
      title: summary,
      raw,
      format: normalizedFormat,
      event: { summary, location, description, dtstart, dtend }
    };
  }

  // 7b. 2FA Authenticator (otpauth://totp/... or otpauth://hotp/...)
  if (/^otpauth:\/\/(totp|hotp)\//i.test(raw)) {
    try {
      const otpUrl = new URL(raw);
      const method = otpUrl.hostname.toLowerCase() === 'hotp' ? 'hotp' : 'totp';
      const rawLabel = decodeURIComponent(otpUrl.pathname.replace(/^\/+/, ''));
      const colonIdx = rawLabel.indexOf(':');
      const labelIssuer = colonIdx !== -1 ? rawLabel.slice(0, colonIdx).trim() : '';
      const account = colonIdx !== -1 ? rawLabel.slice(colonIdx + 1).trim() : rawLabel;
      const issuer = otpUrl.searchParams.get('issuer')?.trim() || labelIssuer || undefined;
      const secret = otpUrl.searchParams.get('secret') || '';
      const algorithm = otpUrl.searchParams.get('algorithm')?.toUpperCase() || undefined;
      const digits = otpUrl.searchParams.get('digits') || undefined;
      const period = otpUrl.searchParams.get('period') || undefined;

      return {
        type: 'otpauth',
        title: issuer || account || '2FA Authenticator',
        raw,
        format: normalizedFormat,
        otpauth: {
          method,
          label: rawLabel,
          issuer,
          account: account || undefined,
          secret,
          algorithm,
          digits,
          period
        }
      };
    } catch {
      return {
        type: 'otpauth',
        title: '2FA Authenticator',
        raw,
        format: normalizedFormat,
        otpauth: {
          method: 'totp',
          label: raw,
          secret: ''
        }
      };
    }
  }

  // 7c. Payment payloads (upi://pay, bitcoin:, ethereum:)
  if (/^upi:\/\/pay\b/i.test(raw)) {
    const queryIdx = raw.indexOf('?');
    const params = new URLSearchParams(queryIdx !== -1 ? raw.slice(queryIdx + 1) : '');
    const recipient = params.get('pa') || raw;
    const name = params.get('pn') || undefined;
    const amount = params.get('am') || undefined;
    const currency = params.get('cu') || 'INR';
    const note = params.get('tn') || undefined;

    return {
      type: 'payment',
      title: name ? `UPI: ${name}` : `UPI: ${recipient}`,
      raw,
      format: normalizedFormat,
      payment: {
        scheme: 'upi',
        recipient,
        name,
        amount,
        currency,
        note
      }
    };
  }

  if (/^(bitcoin|ethereum):/i.test(raw)) {
    const isEth = /^ethereum:/i.test(raw);
    const scheme = isEth ? 'ethereum' : 'bitcoin';
    const afterScheme = raw.slice(raw.indexOf(':') + 1);
    const [addrPart, queryPart = ''] = afterScheme.split('?');
    const recipient = addrPart.split('@')[0].trim();
    const params = new URLSearchParams(queryPart);
    const name = params.get('label') || undefined;
    const amount = params.get('amount') || params.get('value') || undefined;
    const note = params.get('message') || undefined;
    const currency = isEth ? 'ETH' : 'BTC';

    return {
      type: 'payment',
      title: name ? `${currency}: ${name}` : `${currency}: ${recipient.slice(0, 12)}...`,
      raw,
      format: normalizedFormat,
      payment: {
        scheme,
        recipient,
        name,
        amount,
        currency,
        note
      }
    };
  }

  // 7d. Global EMVCo Merchant-Presented Payment QR (Pix / SGQR / PromptPay / DuitNow)
  const emvcoPayment = parseEmvCoPayment(raw);
  if (emvcoPayment) {
    return {
      type: 'payment',
      title: emvcoPayment.name ? `Pay: ${emvcoPayment.name}` : `Pay: ${emvcoPayment.recipient}`,
      raw,
      format: normalizedFormat,
      payment: emvcoPayment
    };
  }

  // 7e. European SEPA EPC GiroCode (BCD) & Swiss QR-Bill (SPC)
  const epcPayment = parseEpcGiroCode(raw);
  if (epcPayment) {
    return {
      type: 'payment',
      title: epcPayment.name ? `SEPA: ${epcPayment.name}` : `SEPA: ${epcPayment.recipient}`,
      raw,
      format: normalizedFormat,
      payment: epcPayment
    };
  }

  const swissPayment = parseSwissQrBill(raw);
  if (swissPayment) {
    return {
      type: 'payment',
      title: swissPayment.name ? `Swiss QR: ${swissPayment.name}` : `Swiss QR: ${swissPayment.recipient}`,
      raw,
      format: normalizedFormat,
      payment: swissPayment
    };
  }

function parseGs1DigitalLinkUrl(parsedUrl: URL): ParsedQRData['gs1'] | undefined {
  const segments = parsedUrl.pathname.split('/').filter(Boolean);
  const idx01 = segments.indexOf('01');
  if (idx01 === -1 || idx01 + 1 >= segments.length) return undefined;
  const gtin = segments[idx01 + 1];
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(gtin)) return undefined;

  // GS1 Mod-10 check digit verification so unrelated URLs containing /01/... do not match
  const body = gtin.slice(0, -1);
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    sum += Number(body[body.length - 1 - i]) * (i % 2 === 0 ? 3 : 1);
  }
  if ((10 - (sum % 10)) % 10 !== Number(gtin[gtin.length - 1])) {
    return undefined;
  }

  let lot: string | undefined;
  let serial: string | undefined;
  for (let i = idx01 + 2; i + 1 < segments.length; i += 2) {
    const ai = segments[i];
    try {
      const val = decodeURIComponent(segments[i + 1]);
      if (ai === '10' && val) lot = val;
      if (ai === '21' && val) serial = val;
    } catch {
      if (ai === '10') lot = segments[i + 1];
      if (ai === '21') serial = segments[i + 1];
    }
  }
  const rawExp = parsedUrl.searchParams.get('17');
  const expiryDate = rawExp && /^\d{6}$/.test(rawExp) ? `20${rawExp.slice(0, 2)}-${rawExp.slice(2, 4)}-${rawExp.slice(4, 6)}` : undefined;

  return { gtin, lot, serial, expiryDate };
}

  // 8. Standard URL / Website
  if (/^https?:\/\//i.test(raw) || /^www\./i.test(raw)) {
    const normalizedUrl = raw.startsWith('www.') ? `https://${raw}` : raw;
    const safety = evaluateURLSafety(normalizedUrl);
    try {
      const parsedUrl = new URL(normalizedUrl);
      const gs1 = parseGs1DigitalLinkUrl(parsedUrl);
      return {
        type: 'url',
        title: gs1 ? `GS1 GTIN: ${gs1.gtin}` : parsedUrl.hostname.replace(/^www\./, ''),
        raw,
        format: normalizedFormat,
        url: normalizedUrl,
        domain: parsedUrl.hostname,
        isHttps: parsedUrl.protocol === 'https:',
        safety,
        ...(gs1 ? { gs1 } : {}),
      };
    } catch (e) {
      return {
        type: 'url',
        title: normalizedUrl,
        raw,
        format: normalizedFormat,
        url: normalizedUrl,
        isHttps: normalizedUrl.startsWith('https://'),
        safety
      };
    }
  }

  // 9. Standard 1D/2D Barcode format (EAN-8, UPC-A, EAN-13, ITF-14, or explicit symbology)
  const trimmed = raw.trim();
  const isDigitBarcode = /^\d{8}$|^\d{12}$|^\d{13}$|^\d{14}$/.test(trimmed);
  if (isDigitBarcode || (normalizedFormat && BARCODE_SYMBOLOGIES.has(normalizedFormat))) {
    let format = normalizedFormat ? formatBarcodeLabel(normalizedFormat) : 'Barcode';
    if (!normalizedFormat) {
      if (trimmed.length === 8) format = 'EAN-8';
      else if (trimmed.length === 12) format = 'UPC-A';
      else if (trimmed.length === 13) format = 'EAN-13';
      else if (trimmed.length === 14) format = 'ITF-14';
    }

    return {
      type: 'barcode',
      title: `${format}: ${trimmed}`,
      raw,
      format: normalizedFormat,
      barcode: {
        code: trimmed,
        format,
        searchUrl: `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`
      }
    };
  }

  // 10. Plain Text / JSON / Other
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      const jsonObj = JSON.parse(trimmed);
      if (jsonObj !== null && typeof jsonObj === 'object') {
        const formattedJson = JSON.stringify(jsonObj, null, 2);
        return {
          type: 'text',
          title: Array.isArray(jsonObj) ? `JSON Array (${jsonObj.length})` : 'JSON Payload',
          raw,
          format: normalizedFormat,
          isJson: true,
          formattedJson
        };
      }
    } catch {
      // Not valid JSON, fall back to plain text
    }
  }

  return {
    type: 'text',
    title: raw.length > 40 ? `${raw.substring(0, 40)}...` : raw,
    raw,
    format: normalizedFormat
  };
}

// Convert an uploaded SVG File to a PNG File via canvas for backend OpenCV compatibility
export async function svgFileToPngFile(file: File): Promise<File> {
  if (typeof document === 'undefined') return file;
  if (!file.type.includes('svg') && !file.name.toLowerCase().endsWith('.svg')) {
    return file;
  }
  const probeCanvas = document.createElement('canvas');
  if (!probeCanvas.getContext || !probeCanvas.getContext('2d')) {
    return file;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: File) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const img = new Image();
    const url = URL.createObjectURL(file);
    const timer = setTimeout(() => finish(file), 4000);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 1024;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return finish(file);
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);

      canvas.toBlob((blob) => {
        if (!blob) return finish(file);
        const pngFile = new File([blob], file.name.replace(/\.svg$/i, '.png'), { type: 'image/png' });
        finish(pngFile);
      }, 'image/png');
    };

    img.onerror = () => {
      finish(file);
    };

    img.src = url;
  });
}

// Downscale oversized images to maxDim (default 1440px) to prevent main-thread ZXing freezes
export async function prepareImageForScanning(file: File, maxDim = 1440): Promise<File> {
  if (typeof document === 'undefined') return file;
  if (!file.type.startsWith('image/')) return file;
  if (file.type.includes('svg') || file.name.toLowerCase().endsWith('.svg')) {
    return svgFileToPngFile(file);
  }
  const probeCanvas = document.createElement('canvas');
  if (!probeCanvas.getContext || !probeCanvas.getContext('2d')) {
    return file;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: File) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const img = new Image();
    const url = URL.createObjectURL(file);
    const timer = setTimeout(() => finish(file), 4000);

    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;

      if (!w || !h || (w <= maxDim && h <= maxDim)) {
        return finish(file);
      }

      const ratio = Math.min(maxDim / w, maxDim / h);
      const targetW = Math.round(w * ratio);
      const targetH = Math.round(h * ratio);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return finish(file);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob((blob) => {
        if (!blob) return finish(file);
        const downsampledFile = new File([blob], file.name.replace(/\.[^.]+$/, '') + '_scaled.png', {
          type: 'image/png'
        });
        finish(downsampledFile);
      }, 'image/png');
    };

    img.onerror = () => {
      finish(file);
    };

    img.src = url;
  });
}

// Extract a pristine high-resolution snapshot from a native <video> element
export async function captureVideoFrame(video: HTMLVideoElement): Promise<File | null> {
  if (typeof document === 'undefined' || !video || !video.videoWidth || !video.videoHeight) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return resolve(null);
      const frameFile = new File([blob], 'camera-snapshot.png', { type: 'image/png' });
      resolve(frameFile);
    }, 'image/png');
  });
}

export interface NormalizeScanOptions {
  maxDim?: number;
  quietZonePx?: number;
  invert?: boolean;
  rotateDeg?: 0 | 90 | 180 | 270;
  cropRect?: ScanCropRect;
}

/**
 * Generates an oriented preview object URL for an image rotated by 0/90/180/270 degrees.
 */
export async function renderRotatedPreviewUrl(
  imageUrl: string,
  rotateDeg: 0 | 90 | 180 | 270
): Promise<string> {
  if (typeof document === 'undefined' || rotateDeg === 0) {
    return imageUrl;
  }
  const probeCanvas = document.createElement('canvas');
  if (!probeCanvas.getContext || !probeCanvas.getContext('2d')) {
    return imageUrl;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (outUrl: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(outUrl);
    };
    const img = new Image();
    const timer = setTimeout(() => finish(imageUrl), 3000);

    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return finish(imageUrl);

      const swap = rotateDeg === 90 || rotateDeg === 270;
      const canvas = document.createElement('canvas');
      canvas.width = swap ? h : w;
      canvas.height = swap ? w : h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return finish(imageUrl);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotateDeg * Math.PI) / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);

      canvas.toBlob((blob) => {
        if (!blob) return finish(imageUrl);
        finish(URL.createObjectURL(blob));
      }, 'image/png');
    };

    img.onerror = () => finish(imageUrl);
    img.src = imageUrl;
  });
}

/**
 * Composites images onto an opaque white background, optionally rotates/crops/inverts,
 * and adds a synthetic white quiet zone to maximize browser QR/barcode decode accuracy.
 */
export async function normalizeImageForScan(
  file: File,
  options: NormalizeScanOptions = {}
): Promise<File> {
  if (typeof document === 'undefined') return file;
  if (!file.type.startsWith('image/') && !file.name.toLowerCase().endsWith('.svg')) {
    return file;
  }
  const probeCanvas = document.createElement('canvas');
  if (!probeCanvas.getContext || !probeCanvas.getContext('2d')) {
    return file;
  }

  const maxDim = options.maxDim ?? 1440;
  const quietZonePx = Math.max(0, options.quietZonePx ?? 32);
  const invert = Boolean(options.invert);
  const rotateDeg = options.rotateDeg ?? 0;
  const cropRect = options.cropRect;

  let workingFile = file;
  if (file.type.includes('svg') || file.name.toLowerCase().endsWith('.svg')) {
    workingFile = await svgFileToPngFile(file);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: File) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const img = new Image();
    const url = URL.createObjectURL(workingFile);
    const timer = setTimeout(() => finish(workingFile), 4000);

    img.onload = () => {
      const naturalW = img.naturalWidth || img.width;
      const naturalH = img.naturalHeight || img.height;
      if (!naturalW || !naturalH) {
        return finish(workingFile);
      }

      // When rotated, orient the source bitmap first so cropRect maps 1:1 with user view
      let drawSource: CanvasImageSource = img;
      let orientedW = naturalW;
      let orientedH = naturalH;

      if (rotateDeg !== 0) {
        const swap = rotateDeg === 90 || rotateDeg === 270;
        const rotCanvas = document.createElement('canvas');
        rotCanvas.width = swap ? naturalH : naturalW;
        rotCanvas.height = swap ? naturalW : naturalH;
        const rCtx = rotCanvas.getContext('2d');
        if (rCtx) {
          rCtx.fillStyle = '#ffffff';
          rCtx.fillRect(0, 0, rotCanvas.width, rotCanvas.height);
          rCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
          rCtx.rotate((rotateDeg * Math.PI) / 180);
          rCtx.drawImage(img, -naturalW / 2, -naturalH / 2, naturalW, naturalH);
          drawSource = rotCanvas;
          orientedW = rotCanvas.width;
          orientedH = rotCanvas.height;
        }
      }

      const sx = cropRect ? Math.max(0, Math.min(1, cropRect.x)) * orientedW : 0;
      const sy = cropRect ? Math.max(0, Math.min(1, cropRect.y)) * orientedH : 0;
      const sw = cropRect
        ? Math.max(1, Math.min(orientedW - sx, Math.max(0.02, cropRect.width) * orientedW))
        : orientedW;
      const sh = cropRect
        ? Math.max(1, Math.min(orientedH - sy, Math.max(0.02, cropRect.height) * orientedH))
        : orientedH;

      const availableMax = Math.max(64, maxDim - quietZonePx * 2);
      const scale = Math.min(1, availableMax / sw, availableMax / sh);
      const drawnW = Math.max(1, Math.round(sw * scale));
      const drawnH = Math.max(1, Math.round(sh * scale));

      const canvas = document.createElement('canvas');
      canvas.width = drawnW + quietZonePx * 2;
      canvas.height = drawnH + quietZonePx * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return finish(workingFile);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (invert) {
        ctx.filter = 'invert(1)';
      }
      ctx.drawImage(drawSource, sx, sy, sw, sh, quietZonePx, quietZonePx, drawnW, drawnH);
      if (invert) {
        ctx.filter = 'none';
      }

      canvas.toBlob((blob) => {
        if (!blob) return finish(workingFile);
        const suffix = invert ? '_inv_padded.png' : cropRect ? '_crop_padded.png' : '_padded.png';
        const baseName = workingFile.name.replace(/\.[^.]+$/, '') || 'scan';
        finish(new File([blob], `${baseName}${suffix}`, { type: 'image/png' }));
      }, 'image/png');
    };

    img.onerror = () => {
      finish(workingFile);
    };

    img.src = url;
  });
}

// Hardware-accelerated native barcode detector (Apple Vision / Android ML Kit / Chrome Shape Detection)
const DESIRED_NATIVE_FORMATS = [
  'qr_code',
  'aztec',
  'data_matrix',
  'pdf417',
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'code_39',
  'code_93',
  'itf',
  'codabar'
];

export async function detectBarcodesNative(source: ImageBitmapSource): Promise<DetectedCode[]> {
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
    return [];
  }
  try {
    const BarcodeDetectorClass = (window as any).BarcodeDetector;
    let formatsToUse = DESIRED_NATIVE_FORMATS;
    if (typeof BarcodeDetectorClass.getSupportedFormats === 'function') {
      const supported: string[] = await BarcodeDetectorClass.getSupportedFormats();
      const filtered = DESIRED_NATIVE_FORMATS.filter((fmt) => supported.includes(fmt));
      if (filtered.length > 0) {
        formatsToUse = filtered;
      }
    }
    const detector = new BarcodeDetectorClass({ formats: formatsToUse });
    const barcodes = await detector.detect(source);
    if (!Array.isArray(barcodes) || barcodes.length === 0) {
      return [];
    }

    const seen = new Set<string>();
    const results: DetectedCode[] = [];
    for (const item of barcodes) {
      if (!item?.rawValue) continue;
      const fmt = normalizeBarcodeFormat(item.format) || 'QR_CODE';
      const dedupeKey = `${fmt}::${item.rawValue}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        results.push({ rawValue: item.rawValue, format: fmt });
      }
    }
    return results;
  } catch {
    return [];
  }
}

export async function detectBarcodeNative(source: ImageBitmapSource): Promise<string | null> {
  const results = await detectBarcodesNative(source);
  return results.length > 0 ? results[0].rawValue : null;
}

/**
 * Maps a parsed QR type to a compact monospace technical tag for history and telemetry.
 */
export function getHistoryTagLabel(type: ParsedQRType, barcodeFormat?: string, isJson?: boolean): string {
  switch (type) {
    case 'url':
      return 'URL';
    case 'whatsapp':
      return 'wa.me';
    case 'wifi':
      return 'WPA';
    case 'vcard':
      return '.vcf';
    case 'email':
      return 'MAIL';
    case 'phone':
      return 'TEL';
    case 'sms':
      return 'SMS';
    case 'geo':
      return 'GPS';
    case 'event':
      return '.ics';
    case 'otpauth':
      return '2FA';
    case 'payment':
      return 'PAY';
    case 'barcode':
      return barcodeFormat ? formatBarcodeLabel(barcodeFormat) : 'EAN';
    default:
      return isJson ? 'JSON' : 'RAW';
  }
}

/**
 * Generates a crisp standalone monochrome SVG string locally via QR matrix generation.
 */
export function generateLocalQRSvg(data: string, quietZone = 4): string {
  const { modules, modulesCount } = generateQRMatrix(data, 'M');
  const total = modulesCount + quietZone * 2;
  const parts: string[] = [];

  for (let r = 0; r < modulesCount; r++) {
    for (let c = 0; c < modulesCount; c++) {
      if (modules[r][c]) {
        parts.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">`,
    `<rect width="${total}" height="${total}" fill="#ffffff"/>`,
    `<path d="${parts.join('')}" fill="#000000"/>`,
    `</svg>`
  ].join('');
}

const EAN13_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN13_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN13_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN13_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/**
 * Generates a valid, scannable EAN-13 linear barcode SVG locally for sample & history previews.
 */
export function generateSampleEan13Svg(code = '4006381333931'): string {
  const digits = code.replace(/\D/g, '').padStart(13, '0').slice(0, 13);
  const first = Number(digits[0]);
  const parity = EAN13_PARITY[first] || 'LLLLLL';

  let bits = '101'; // Left guard
  for (let i = 1; i <= 6; i++) {
    const d = Number(digits[i]);
    bits += parity[i - 1] === 'G' ? EAN13_G[d] : EAN13_L[d];
  }
  bits += '01010'; // Center guard
  for (let i = 7; i <= 12; i++) {
    bits += EAN13_R[Number(digits[i])];
  }
  bits += '101'; // Right guard

  const quiet = 10;
  const barW = 2;
  const totalW = (bits.length + quiet * 2) * barW;
  const height = 108;
  const rects: string[] = [];

  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== '1') continue;
    const isGuard = i < 3 || (i >= 45 && i < 50) || i >= 92;
    const barH = isGuard ? 76 : 68;
    const x = (quiet + i) * barW;
    rects.push(`<rect x="${x}" y="12" width="${barW}" height="${barH}" fill="#18181b"/>`);
  }

  const label = `${digits[0]} ${digits.slice(1, 7)} ${digits.slice(7, 13)}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${height}" shape-rendering="crispEdges">`,
    `<rect width="${totalW}" height="${height}" fill="#ffffff"/>`,
    ...rects,
    `<text x="${totalW / 2}" y="99" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="500" fill="#18181b">${label}</text>`,
    `</svg>`
  ].join('');
}

/**
 * Renders a crisp monochrome PNG QR code locally on an HTML canvas (zero server round-trip).
 */
export async function generateLocalQRPngBlob(data: string, targetSize = 1024, quietZone = 4): Promise<Blob> {
  const { modules, modulesCount } = generateQRMatrix(data, 'M');
  const total = modulesCount + quietZone * 2;
  const modulePx = Math.max(1, Math.floor(targetSize / total));
  const canvasSize = total * modulePx;

  const canvas = document.createElement('canvas');
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvasSize, canvasSize);

  ctx.fillStyle = '#000000';
  for (let r = 0; r < modulesCount; r++) {
    for (let c = 0; c < modulesCount; c++) {
      if (modules[r][c]) {
        ctx.fillRect((c + quietZone) * modulePx, (r + quietZone) * modulePx, modulePx, modulePx);
      }
    }
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error('Failed to encode PNG blob'));
      else resolve(blob);
    }, 'image/png');
  });
}
