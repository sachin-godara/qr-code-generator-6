/**
 * Pure payload encoders & spec-strict validators for:
 * - European SEPA EPC GiroCode (EPC069-12 v002)
 * - Brazilian Pix Static EMVCo BR Code (BCB Manual)
 * - UTM Campaign URL parameter assembly
 */

export interface EpcSepaInput {
  bic?: string;
  beneficiaryName: string;
  iban: string;
  amountEur?: string;
  purposeCode?: string;
  structuredRef?: string;
  remittanceText?: string;
  originatorNote?: string;
}

export interface EpcSepaResult {
  payload: string;
  byteLength: number;
  valid: boolean;
  errorKey?:
    | 'nameRequired'
    | 'nameTooLong'
    | 'invalidIban'
    | 'invalidBic'
    | 'invalidAmount'
    | 'invalidPurpose'
    | 'refAndTextConflict'
    | 'exceedsByteLimit';
}

export type PixKeyKind = 'auto' | 'cpf' | 'cnpj' | 'email' | 'phone' | 'evp';

export interface PixBrCodeInput {
  pixKey: string;
  keyKind?: PixKeyKind;
  merchantName: string;
  merchantCity: string;
  amountBrl?: string;
  txid?: string;
  description?: string;
}

export interface PixBrCodeResult {
  payload: string;
  normalizedKey: string;
  detectedKind: Exclude<PixKeyKind, 'auto'> | 'unknown';
  valid: boolean;
  errorKey?:
    | 'keyRequired'
    | 'invalidKey'
    | 'invalidCpf'
    | 'invalidCnpj'
    | 'invalidEmail'
    | 'invalidPhone'
    | 'invalidEvp'
    | 'nameRequired'
    | 'cityRequired'
    | 'invalidAmount';
}

export interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
}

const utf8Encoder = new TextEncoder();

export function getUtf8ByteLength(text: string): number {
  return utf8Encoder.encode(text).length;
}

/**
 * ISO 13616 IBAN Mod-97 check using BigInt to avoid JS Number precision overflow on 60+ digit strings.
 */
export function validateIbanMod97(rawIban: string): boolean {
  const clean = rawIban.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(clean)) {
    return false;
  }
  const rearranged = clean.slice(4) + clean.slice(0, 4);
  let numericStr = '';
  for (let i = 0; i < rearranged.length; i++) {
    const code = rearranged.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      numericStr += rearranged[i];
    } else if (code >= 65 && code <= 90) {
      numericStr += String(code - 55);
    } else {
      return false;
    }
  }
  return BigInt(numericStr) % 97n === 1n;
}

/**
 * Builds an EPC069-12 v002 SEPA GiroCode string preserving exact intermediate blank line slots
 * while trimming trailing empty lines and enforcing the strict 331-byte UTF-8 ceiling.
 */
export function buildEpcSepaPayload(input: EpcSepaInput): EpcSepaResult {
  const bic = (input.bic || '').replace(/\s+/g, '').toUpperCase();
  const beneficiaryName = (input.beneficiaryName || '').trim();
  const iban = (input.iban || '').replace(/\s+/g, '').toUpperCase();
  const rawAmt = (input.amountEur || '').trim().replace(',', '.');
  const purposeCode = (input.purposeCode || '').trim().toUpperCase();
  const structuredRef = (input.structuredRef || '').trim().slice(0, 35);
  const remittanceText = (input.remittanceText || '').trim().slice(0, 140);
  const originatorNote = (input.originatorNote || '').trim().slice(0, 70);

  let amountFormatted = '';
  if (rawAmt) {
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(rawAmt)) {
      return { payload: '', byteLength: 0, valid: false, errorKey: 'invalidAmount' };
    }
    const num = Number(rawAmt);
    if (!Number.isFinite(num) || num < 0.01 || num > 999999999.99) {
      return { payload: '', byteLength: 0, valid: false, errorKey: 'invalidAmount' };
    }
    amountFormatted = `EUR${num.toFixed(2)}`;
  }

  if (bic && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic)) {
    return { payload: '', byteLength: 0, valid: false, errorKey: 'invalidBic' };
  }
  if (!beneficiaryName) {
    return { payload: '', byteLength: 0, valid: false, errorKey: 'nameRequired' };
  }
  if (beneficiaryName.length > 70) {
    return { payload: '', byteLength: 0, valid: false, errorKey: 'nameTooLong' };
  }
  if (!validateIbanMod97(iban)) {
    return { payload: '', byteLength: 0, valid: false, errorKey: 'invalidIban' };
  }
  if (purposeCode && !/^[A-Z0-9]{4}$/.test(purposeCode)) {
    return { payload: '', byteLength: 0, valid: false, errorKey: 'invalidPurpose' };
  }
  if (structuredRef && remittanceText) {
    return { payload: '', byteLength: 0, valid: false, errorKey: 'refAndTextConflict' };
  }

  const lines = [
    'BCD',
    '002',
    '1',
    'SCT',
    bic,
    beneficiaryName,
    iban,
    amountFormatted,
    purposeCode,
    structuredRef,
    structuredRef ? '' : remittanceText,
    originatorNote,
  ];

  while (lines.length > 7 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  const payload = lines.join('\n');
  const byteLength = getUtf8ByteLength(payload);
  if (byteLength > 331) {
    return { payload, byteLength, valid: false, errorKey: 'exceedsByteLimit' };
  }

  return { payload, byteLength, valid: true };
}

/**
 * Validates Brazilian CPF (11 digits with Mod-11 check digits).
 */
export function validateCpfMod11(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }
  for (let t = 9; t < 11; t++) {
    let sum = 0;
    for (let i = 0; i < t; i++) {
      sum += Number(digits[i]) * (t + 1 - i);
    }
    const check = ((sum * 10) % 11) % 10;
    if (Number(digits[t]) !== check) {
      return false;
    }
  }
  return true;
}

/**
 * Validates Brazilian CNPJ (14 digits with Mod-11 check digits).
 */
export function validateCnpjMod11(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) {
    return false;
  }
  const calc = (len: number): number => {
    const weights =
      len === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < len; i++) {
      sum += Number(digits[i]) * weights[i];
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };
  return Number(digits[12]) === calc(12) && Number(digits[13]) === calc(13);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizePixKey(
  rawKey: string,
  preferredKind: PixKeyKind = 'auto'
): {
  normalized: string;
  kind: Exclude<PixKeyKind, 'auto'> | 'unknown';
  errorKey?: PixBrCodeResult['errorKey'];
} {
  const trimmed = (rawKey || '').trim();
  if (!trimmed) {
    return { normalized: '', kind: 'unknown', errorKey: 'keyRequired' };
  }

  let kind: Exclude<PixKeyKind, 'auto'> | 'unknown' =
    preferredKind === 'auto' ? 'unknown' : preferredKind;

  if (preferredKind === 'auto') {
    if (trimmed.includes('@')) {
      kind = 'email';
    } else if (UUID_RE.test(trimmed)) {
      kind = 'evp';
    } else if (trimmed.startsWith('+')) {
      kind = 'phone';
    } else {
      const onlyDigits = trimmed.replace(/\D/g, '');
      if (/^\(\d{2}\)\s*9?\d{4}-?\d{4}$/.test(trimmed)) {
        kind = 'phone';
      } else if (onlyDigits.length === 14) {
        kind = 'cnpj';
      } else if (onlyDigits.length === 11) {
        kind = validateCpfMod11(onlyDigits) ? 'cpf' : /^(\d{2})9\d{8}$/.test(onlyDigits) ? 'phone' : 'cpf';
      } else if (onlyDigits.length === 10) {
        kind = 'phone';
      }
    }
  }

  switch (kind) {
    case 'evp': {
      const lower = trimmed.toLowerCase();
      if (!UUID_RE.test(lower)) {
        return { normalized: lower, kind: 'evp', errorKey: 'invalidEvp' };
      }
      return { normalized: lower, kind: 'evp' };
    }
    case 'email': {
      const email = trimmed.toLowerCase();
      if (!EMAIL_RE.test(email) || email.length > 77) {
        return { normalized: email, kind: 'email', errorKey: 'invalidEmail' };
      }
      return { normalized: email, kind: 'email' };
    }
    case 'cpf': {
      const digits = trimmed.replace(/\D/g, '');
      if (!validateCpfMod11(digits)) {
        return { normalized: digits, kind: 'cpf', errorKey: 'invalidCpf' };
      }
      return { normalized: digits, kind: 'cpf' };
    }
    case 'cnpj': {
      const digits = trimmed.replace(/\D/g, '');
      if (!validateCnpjMod11(digits)) {
        return { normalized: digits, kind: 'cnpj', errorKey: 'invalidCnpj' };
      }
      return { normalized: digits, kind: 'cnpj' };
    }
    case 'phone': {
      const compact = trimmed.replace(/[\s().-]/g, '');
      const e164 = compact.startsWith('+')
        ? compact
        : /^\d{10,11}$/.test(compact)
          ? `+55${compact}`
          : compact.startsWith('55') && compact.length >= 12 && compact.length <= 13
            ? `+${compact}`
            : `+${compact}`;
      if (!/^\+[1-9]\d{9,14}$/.test(e164)) {
        return { normalized: e164, kind: 'phone', errorKey: 'invalidPhone' };
      }
      return { normalized: e164, kind: 'phone' };
    }
    default:
      return { normalized: trimmed, kind: 'unknown', errorKey: 'invalidKey' };
  }
}

/**
 * Transliterates Latin diacritics to ASCII printable chars before TLV length measurement.
 */
export function sanitizeEmvAscii(text: string, maxLen: number): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Computes CRC-16/CCITT-FALSE (init=0xFFFF, poly=0x1021) over UTF-8 payload bytes.
 */
export function computeEmvCrc16(payload: string): string {
  const bytes = utf8Encoder.encode(payload);
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function encodeTlv(tag: string, value: string): string {
  const len = getUtf8ByteLength(value);
  return `${tag}${String(len).padStart(2, '0')}${value}`;
}

/**
 * Builds a reusable BCB Static Pix BR Code EMVCo payload (intentionally omits Tag 01).
 */
export function buildPixEmvCoPayload(input: PixBrCodeInput): PixBrCodeResult {
  const keyCheck = normalizePixKey(input.pixKey, input.keyKind || 'auto');
  if (keyCheck.errorKey) {
    return {
      payload: '',
      normalizedKey: keyCheck.normalized,
      detectedKind: keyCheck.kind,
      valid: false,
      errorKey: keyCheck.errorKey,
    };
  }

  const merchantName = sanitizeEmvAscii(input.merchantName, 25);
  if (!merchantName) {
    return {
      payload: '',
      normalizedKey: keyCheck.normalized,
      detectedKind: keyCheck.kind,
      valid: false,
      errorKey: 'nameRequired',
    };
  }

  const merchantCity = sanitizeEmvAscii(input.merchantCity, 15);
  if (!merchantCity) {
    return {
      payload: '',
      normalizedKey: keyCheck.normalized,
      detectedKind: keyCheck.kind,
      valid: false,
      errorKey: 'cityRequired',
    };
  }

  const rawAmt = (input.amountBrl || '').trim().replace(',', '.');
  let amountFormatted = '';
  if (rawAmt) {
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(rawAmt)) {
      return {
        payload: '',
        normalizedKey: keyCheck.normalized,
        detectedKind: keyCheck.kind,
        valid: false,
        errorKey: 'invalidAmount',
      };
    }
    const num = Number(rawAmt);
    if (!Number.isFinite(num) || num <= 0) {
      return {
        payload: '',
        normalizedKey: keyCheck.normalized,
        detectedKind: keyCheck.kind,
        valid: false,
        errorKey: 'invalidAmount',
      };
    }
    amountFormatted = num.toFixed(2);
  }

  // Subtags inside Tag 26: 00 (GUI) + 01 (Pix key) + optional 02 (Description, capped so Tag 26 <= 99 chars)
  const guiSub = encodeTlv('00', 'br.gov.bcb.pix');
  const keySub = encodeTlv('01', keyCheck.normalized);
  const usedBytes = guiSub.length + keySub.length;
  const maxDescLen = Math.max(0, 99 - usedBytes - 4);
  const cleanDesc = sanitizeEmvAscii(input.description || '', maxDescLen);
  const descSub = cleanDesc ? encodeTlv('02', cleanDesc) : '';
  const merchantAccountInfo = encodeTlv('26', guiSub + keySub + descSub);

  const cleanTxid = (input.txid || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 25);
  const additionalData = encodeTlv('62', encodeTlv('05', cleanTxid || '***'));

  const parts = [
    encodeTlv('00', '01'),
    merchantAccountInfo,
    encodeTlv('52', '0000'),
    encodeTlv('53', '986'),
    ...(amountFormatted ? [encodeTlv('54', amountFormatted)] : []),
    encodeTlv('58', 'BR'),
    encodeTlv('59', merchantName),
    encodeTlv('60', merchantCity),
    additionalData,
  ];

  const payloadWithoutCrc = `${parts.join('')}6304`;
  const crc = computeEmvCrc16(payloadWithoutCrc);
  return {
    payload: `${payloadWithoutCrc}${crc}`,
    normalizedKey: keyCheck.normalized,
    detectedKind: keyCheck.kind,
    valid: true,
  };
}

const UTM_KEYS: Array<keyof UtmParams> = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
];

/**
 * Appends non-empty UTM campaign parameters to a URL without mutating raw typing state when empty.
 * Preserves existing non-UTM query params and `#hash` fragments.
 */
export function buildUrlWithUtm(rawBaseUrl: string, utm: UtmParams): string {
  const trimmed = (rawBaseUrl || '').trim();
  const hasAnyUtm = UTM_KEYS.some((k) => Boolean((utm[k] || '').trim()));
  if (!hasAnyUtm) {
    return trimmed;
  }
  if (!trimmed) {
    return '';
  }

  const normalized = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(normalized);
    for (const k of UTM_KEYS) {
      const val = (utm[k] || '').trim();
      if (val) {
        parsed.searchParams.set(k, val);
      } else {
        parsed.searchParams.delete(k);
      }
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

export function extractUtmFromUrl(rawUrl: string): { baseUrl: string; utm: UtmParams } {
  const emptyUtm: UtmParams = {
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_term: '',
    utm_content: '',
  };
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return { baseUrl: '', utm: emptyUtm };

  try {
    const parsed = new URL(
      /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    const extracted: UtmParams = { ...emptyUtm };
    let foundUtm = false;
    for (const k of UTM_KEYS) {
      const val = parsed.searchParams.get(k);
      if (val) {
        extracted[k] = val;
        parsed.searchParams.delete(k);
        foundUtm = true;
      }
    }
    if (!foundUtm) {
      return { baseUrl: trimmed, utm: emptyUtm };
    }
    return { baseUrl: parsed.toString(), utm: extracted };
  } catch {
    return { baseUrl: trimmed, utm: emptyUtm };
  }
}

export interface Gs1DigitalLinkInput {
  gtin: string;
  resolverDomain?: string;
  lot?: string;
  serial?: string;
  expiryYymmdd?: string;
}

export interface Gs1DigitalLinkResult {
  payload: string;
  gtin14: string;
  valid: boolean;
  errorKey?:
    | 'gtinRequired'
    | 'invalidGtinLength'
    | 'invalidGtinChecksum'
    | 'invalidResolverDomain'
    | 'invalidExpiry';
}

/**
 * Validates GS1 GTIN-8, GTIN-12 (UPC-A), GTIN-13 (EAN-13), or GTIN-14 via Mod-10 check digit.
 */
export function validateGtinMod10(rawGtin: string): boolean {
  const digits = (rawGtin || '').replace(/[\s-]/g, '');
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) {
    return false;
  }
  const body = digits.slice(0, -1);
  const actualCheck = Number(digits[digits.length - 1]);
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    const digit = Number(body[body.length - 1 - i]);
    sum += digit * (i % 2 === 0 ? 3 : 1);
  }
  const expectedCheck = (10 - (sum % 10)) % 10;
  return actualCheck === expectedCheck;
}

export function normalizeGtin14(rawGtin: string): string {
  const digits = (rawGtin || '').replace(/[\s-]/g, '');
  return digits.padStart(14, '0');
}

/**
 * Validates GS1 AI (17) YYMMDD date (allows DD=00 per GS1 spec meaning last day of month).
 */
export function validateGs1DateYYMMDD(raw: string): boolean {
  const clean = (raw || '').trim();
  if (!/^\d{6}$/.test(clean)) return false;
  const yy = 2000 + Number(clean.slice(0, 2));
  const mm = Number(clean.slice(2, 4));
  const dd = Number(clean.slice(4, 6));
  if (mm < 1 || mm > 12) return false;
  if (dd === 0) return true;
  const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  return dd >= 1 && dd <= daysInMonth;
}

/**
 * Builds a GS1 Digital Link canonical URI: `https://{domain}/01/{gtin14}[/10/{lot}][/21/{serial}][?17={yymmdd}]`.
 */
export function buildGs1DigitalLinkPayload(input: Gs1DigitalLinkInput): Gs1DigitalLinkResult {
  const digits = (input.gtin || '').replace(/[\s-]/g, '');
  if (!digits) {
    return { payload: '', gtin14: '', valid: false, errorKey: 'gtinRequired' };
  }
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) {
    return { payload: '', gtin14: '', valid: false, errorKey: 'invalidGtinLength' };
  }
  if (!validateGtinMod10(digits)) {
    return { payload: '', gtin14: '', valid: false, errorKey: 'invalidGtinChecksum' };
  }

  const rawDomain = (input.resolverDomain || 'https://id.gs1.org').trim();
  if (/^(?:javascript|data|vbscript|file):/i.test(rawDomain)) {
    return { payload: '', gtin14: '', valid: false, errorKey: 'invalidResolverDomain' };
  }
  const normalizedDomain = /^https?:\/\//i.test(rawDomain) ? rawDomain : `https://${rawDomain}`;
  let baseOrigin: string;
  let basePath = '';
  try {
    const parsed = new URL(normalizedDomain);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { payload: '', gtin14: '', valid: false, errorKey: 'invalidResolverDomain' };
    }
    baseOrigin = parsed.origin;
    basePath = parsed.pathname.replace(/\/+$/, '');
  } catch {
    return { payload: '', gtin14: '', valid: false, errorKey: 'invalidResolverDomain' };
  }

  const expiry = (input.expiryYymmdd || '').trim();
  if (expiry && !validateGs1DateYYMMDD(expiry)) {
    return { payload: '', gtin14: '', valid: false, errorKey: 'invalidExpiry' };
  }

  const gtin14 = normalizeGtin14(digits);
  const lot = (input.lot || '').trim();
  const serial = (input.serial || '').trim();

  let path = `${basePath}/01/${gtin14}`;
  if (lot) path += `/10/${encodeURIComponent(lot)}`;
  if (serial) path += `/21/${encodeURIComponent(serial)}`;

  const query = expiry ? `?17=${expiry}` : '';
  return {
    payload: `${baseOrigin}${path}${query}`,
    gtin14,
    valid: true,
  };
}

