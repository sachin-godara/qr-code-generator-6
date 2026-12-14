import { describe, it, expect } from 'vitest';
import {
  buildEventIcal,
  buildWifiPayload,
  detectUsdtNetworkFromAddress,
  escapeVCardField,
  escapeWifiField,
  normalizeIcalLocalDateTime,
  parseEventIcal,
  parseWifiPayload,
  splitUnescaped,
  unescapeVCardField,
  validateUsdtAddress,
} from '../utils/qrPayloadEncoding';
import { inferStudioContentType, parseQRContent } from '../react/scanner/scannerUtils';

describe('qrPayloadEncoding & scanner parity', () => {
  it('escapes and round-trips Wi-Fi special characters including first-field T:', () => {
    const payload = buildWifiPayload({
      type: 'WPA',
      ssid: 'Cafe;Guest:Net\\01,A',
      pass: 'p@ss;word:12,3\\',
      hidden: true,
    });
    expect(payload).toBe('WIFI:T:WPA;S:Cafe\\;Guest\\:Net\\\\01\\,A;P:p@ss\\;word\\:12\\,3\\\\;H:true;;');
    expect(escapeWifiField('a;b:c,d\\e')).toBe('a\\;b\\:c\\,d\\\\e');

    const parsedForm = parseWifiPayload(payload);
    expect(parsedForm).toEqual({
      type: 'WPA',
      ssid: 'Cafe;Guest:Net\\01,A',
      pass: 'p@ss;word:12,3\\',
      hidden: true,
    });

    const scanned = parseQRContent(payload);
    expect(scanned.type).toBe('wifi');
    expect(scanned.wifi?.authType).toBe('WPA');
    expect(scanned.wifi?.ssid).toBe('Cafe;Guest:Net\\01,A');
    expect(scanned.wifi?.password).toBe('p@ss;word:12,3\\');
    expect(scanned.wifi?.hidden).toBe(true);
  });

  it('normalizes iCalendar local datetimes without seconds overflow and wraps RFC 5545 CRLF', () => {
    expect(normalizeIcalLocalDateTime('2026-09-15T18:00')).toBe('20260915T180000');
    // Crucial check: seconds-present input must NOT become 17-char 20260915T18000000
    expect(normalizeIcalLocalDateTime('2026-09-15T18:00:00')).toBe('20260915T180000');

    const ics = buildEventIcal({
      title: 'Launch, Expo; 2026',
      loc: 'Hall A; Floor 2',
      desc: 'Line 1\r\nLine 2, Note; A\\B',
      start: '2026-09-15T18:00:00',
      end: '2026-09-15T20:30',
    });
    expect(ics).toContain('\r\n');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0')).toBe(true);
    expect(ics).toContain('DTSTART:20260915T180000\r\n');
    expect(ics).toContain('DTEND:20260915T203000\r\n');
    expect(ics).toContain('DESCRIPTION:Line 1\\nLine 2\\, Note\\; A\\\\B\r\n');

    expect(inferStudioContentType(ics)).toBe('event');
    const parsedForm = parseEventIcal(ics);
    expect(parsedForm).toEqual({
      title: 'Launch, Expo; 2026',
      loc: 'Hall A; Floor 2',
      desc: 'Line 1\nLine 2, Note; A\\B',
      start: '2026-09-15T18:00',
      end: '2026-09-15T20:30',
    });

    const scanned = parseQRContent(ics);
    expect(scanned.type).toBe('event');
    expect(scanned.event?.summary).toBe('Launch, Expo; 2026');
    expect(scanned.event?.description).toBe('Line 1\nLine 2, Note; A\\B');
    expect(scanned.event?.dtstart).toBe('20260915T180000');
  });

  it('handles unescaped-semicolon splitting even when fields end in escaped backslashes', () => {
    const rawN = 'Doe\\;Company\\\\;John';
    const parts = splitUnescaped(rawN, ';');
    expect(parts).toEqual(['Doe\\;Company\\\\', 'John']);
    expect(parts.map(unescapeVCardField)).toEqual(['Doe;Company\\', 'John']);

    const escaped = escapeVCardField('Acme, Inc.; Dept\\2\nSuite 4');
    expect(escaped).toBe('Acme\\, Inc.\\; Dept\\\\2\\nSuite 4');
    expect(unescapeVCardField(escaped)).toBe('Acme, Inc.; Dept\\2\nSuite 4');

    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Company\\\\;Alex;;;',
      'FN:Alex Company\\\\',
      'ORG:Dev\\;Ops\\, Team',
      'END:VCARD',
    ].join('\n');
    const scanned = parseQRContent(vcard);
    expect(scanned.type).toBe('vcard');
    expect(scanned.vcard?.org).toBe('Dev;Ops, Team');
  });

  it('validates clean plain-address USDT formats without emitting EIP-681 URIs', () => {
    const tron = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
    const eth = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';
    const sol = '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV';

    expect(validateUsdtAddress(tron, 'TRC-20')).toBe(true);
    expect(validateUsdtAddress(eth, 'TRC-20')).toBe(false);
    expect(validateUsdtAddress(eth, 'ERC-20')).toBe(true);
    expect(validateUsdtAddress(sol, 'Solana')).toBe(true);

    expect(detectUsdtNetworkFromAddress(tron)).toBe('TRC-20');
    expect(detectUsdtNetworkFromAddress(eth)).toBe('ERC-20');
    expect(detectUsdtNetworkFromAddress(sol)).toBe('Solana');
  });
});
