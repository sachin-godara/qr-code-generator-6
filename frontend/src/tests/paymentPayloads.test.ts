import { describe, it, expect } from 'vitest';
import {
  buildEpcSepaPayload,
  buildGs1DigitalLinkPayload,
  buildPixEmvCoPayload,
  buildUrlWithUtm,
  computeEmvCrc16,
  extractUtmFromUrl,
  getUtf8ByteLength,
  normalizeGtin14,
  normalizePixKey,
  validateCnpjMod11,
  validateCpfMod11,
  validateGs1DateYYMMDD,
  validateGtinMod10,
  validateIbanMod97,
} from '../utils/paymentPayloads';
import { parseQRContent } from '../react/scanner/scannerUtils';

describe('SEPA EPC GiroCode encoder (EPC069-12 v002)', () => {
  it('validates IBAN Mod-97 using BigInt including long >16-digit IBANs without overflow', () => {
    expect(validateIbanMod97('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(validateIbanMod97('DE89 3704 0044 0532 0130 01')).toBe(false);
    // 29-char BR IBAN (rearranged digit expansion > 40 digits, overflows JS Number)
    expect(validateIbanMod97('BR9700360305000010009795493P1')).toBe(true);
    expect(validateIbanMod97('BR9700360305000010009795493P2')).toBe(false);
  });

  it('preserves intermediate blank lines, trims trailing blanks, and decodes in Scanner', () => {
    const res = buildEpcSepaPayload({
      beneficiaryName: 'Bäckerei Müller GmbH',
      iban: 'de89 3704 0044 0532 0130 00',
      amountEur: '42.50',
      remittanceText: 'Rechnung 2026-88',
    });
    expect(res.valid).toBe(true);
    const lines = res.payload.split('\n');
    expect(lines).toEqual([
      'BCD',
      '002',
      '1',
      'SCT',
      '', // omitted BIC slot preserved
      'Bäckerei Müller GmbH',
      'DE89370400440532013000',
      'EUR42.50',
      '', // omitted purpose slot preserved
      '', // omitted structured reference slot preserved
      'Rechnung 2026-88',
    ]);
    expect(res.payload.endsWith('\n')).toBe(false);

    const parsed = parseQRContent(res.payload);
    expect(parsed.type).toBe('payment');
    expect(parsed.payment?.scheme).toBe('epc');
    expect(parsed.payment?.recipient).toBe('DE89370400440532013000');
    expect(parsed.payment?.amount).toBe('42.50');
    expect(parsed.payment?.currency).toBe('EUR');
    expect(parsed.payment?.note).toBe('Rechnung 2026-88');
  });

  it('enforces the 331-byte cap using UTF-8 byte length for umlauts', () => {
    // 70 UTF-8 2-byte chars ('ä') = 140 bytes; fill extra lines to push UTF-8 > 331 even if chars < 331
    const res = buildEpcSepaPayload({
      bic: 'COBADEFFXXX',
      beneficiaryName: 'ä'.repeat(70), // 70 chars = 140 UTF-8 bytes
      iban: 'DE89370400440532013000',
      amountEur: '999.99',
      purposeCode: 'GDDS',
      remittanceText: 'ö'.repeat(110), // 110 chars = 220 UTF-8 bytes -> total > 331 bytes, < 300 chars!
    });
    expect(res.valid).toBe(false);
    expect(res.errorKey).toBe('exceedsByteLimit');
    expect(res.byteLength).toBeGreaterThan(331);
    expect(getUtf8ByteLength(res.payload)).toBe(res.byteLength);
  });
});

describe('Pix Static EMVCo BR Code encoder (BCB Spec)', () => {
  it('computes exact standard CRC-16/CCITT-FALSE (0x29B1 on 123456789)', () => {
    expect(computeEmvCrc16('123456789')).toBe('29B1');
  });

  it('validates CPF & CNPJ Mod-11 check digits and normalizes Pix keys cleanly', () => {
    expect(validateCpfMod11('529.982.247-25')).toBe(true);
    expect(validateCpfMod11('529.982.247-24')).toBe(false);
    expect(validateCpfMod11('111.111.111-11')).toBe(false);

    expect(validateCnpjMod11('11.222.333/0001-81')).toBe(true);
    expect(validateCnpjMod11('11.222.333/0001-82')).toBe(false);

    expect(normalizePixKey('(11) 98765-4321', 'phone').normalized).toBe('+5511987654321');
    expect(normalizePixKey('123E4567-E89B-12D3-A456-426614174000', 'evp').normalized).toBe(
      '123e4567-e89b-12d3-a456-426614174000'
    );
  });

  it('omits Tag 01, normalizes diacritics, appends valid CRC-16 over 6304, and round-trips in Scanner', () => {
    const res = buildPixEmvCoPayload({
      pixKey: '529.982.247-25',
      keyKind: 'cpf',
      merchantName: 'Café João & Maria',
      merchantCity: 'São Paulo',
      amountBrl: '29.90',
      txid: 'Pedido01',
      description: 'Mesa 04',
    });
    expect(res.valid).toBe(true);
    // Tag 00=01 immediately followed by Tag 26 (NO Tag 01 initiation tag)
    expect(res.payload.startsWith('00020126')).toBe(true);
    expect(res.payload).toContain('br.gov.bcb.pix');
    expect(res.payload).toContain('5917Cafe Joao & Maria');
    expect(res.payload).toContain('6009Sao Paulo');

    const bodyWithTag63 = res.payload.slice(0, -4);
    const actualCrc = res.payload.slice(-4);
    expect(bodyWithTag63.endsWith('6304')).toBe(true);
    expect(computeEmvCrc16(bodyWithTag63)).toBe(actualCrc);

    const parsed = parseQRContent(res.payload);
    expect(parsed.type).toBe('payment');
    expect(parsed.payment?.scheme).toBe('emvco');
    expect(parsed.payment?.name).toBe('Cafe Joao & Maria');
    expect(parsed.payment?.recipient).toBe('Sao Paulo, BR');
    expect(parsed.payment?.currency).toBe('BRL');
    expect(parsed.payment?.amount).toBe('29.90');
    expect(parsed.payment?.note).toContain('Pix: 52998224725');
    expect(parsed.payment?.note).toContain('Mesa 04');
    expect(parsed.payment?.note).toContain('TXID Pedido01');
  });
});

describe('UTM Campaign URL Builder', () => {
  it('leaves partial raw domain untouched when UTM params are empty, and preserves path/hash when active', () => {
    expect(buildUrlWithUtm('example.com', {})).toBe('example.com');
    const built = buildUrlWithUtm('example.com/menu?table=4#desserts', {
      utm_source: 'flyer',
      utm_medium: 'print',
      utm_campaign: 'summer_2026',
    });
    expect(built).toBe(
      'https://example.com/menu?table=4&utm_source=flyer&utm_medium=print&utm_campaign=summer_2026#desserts'
    );

    const extracted = extractUtmFromUrl(built);
    expect(extracted.baseUrl).toBe('https://example.com/menu?table=4#desserts');
    expect(extracted.utm.utm_source).toBe('flyer');
    expect(extracted.utm.utm_medium).toBe('print');
    expect(extracted.utm.utm_campaign).toBe('summer_2026');
  });
});

describe('GS1 Digital Link Packaging URI encoder & Scanner round-trip', () => {
  it('validates GTIN-8/12/13/14 Mod-10 check digits and YYMMDD expiry dates (including DD=00)', () => {
    expect(validateGtinMod10('4006381333931')).toBe(true); // EAN-13
    expect(validateGtinMod10('4006381333932')).toBe(false);
    expect(validateGtinMod10('012345678905')).toBe(true); // UPC-A 12-digit
    expect(normalizeGtin14('4006381333931')).toBe('04006381333931');
    expect(validateGtinMod10(normalizeGtin14('4006381333931'))).toBe(true);

    expect(validateGs1DateYYMMDD('271231')).toBe(true);
    expect(validateGs1DateYYMMDD('270200')).toBe(true); // GS1 month-level DD=00
    expect(validateGs1DateYYMMDD('270230')).toBe(false); // Invalid Feb 30
  });

  it('builds canonical GS1 Digital Link URIs with AI /10 lot, /21 serial, ?17 expiry and decodes in Scanner', () => {
    const res = buildGs1DigitalLinkPayload({
      gtin: '4006381333931',
      resolverDomain: 'qr.brand.example',
      lot: 'LOT 2026-A',
      serial: 'SN9988',
      expiryYymmdd: '271231',
    });
    expect(res.valid).toBe(true);
    expect(res.gtin14).toBe('04006381333931');
    expect(res.payload).toBe(
      'https://qr.brand.example/01/04006381333931/10/LOT%202026-A/21/SN9988?17=271231'
    );

    const parsed = parseQRContent(res.payload);
    expect(parsed.type).toBe('url');
    expect(parsed.gs1?.gtin).toBe('04006381333931');
    expect(parsed.gs1?.lot).toBe('LOT 2026-A');
    expect(parsed.gs1?.serial).toBe('SN9988');
    expect(parsed.gs1?.expiryDate).toBe('2027-12-31');
  });
});
