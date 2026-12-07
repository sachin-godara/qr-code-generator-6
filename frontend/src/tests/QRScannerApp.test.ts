import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  parseQRContent,
  evaluateURLSafety,
  getCreatorUrl,
  inferStudioContentType,
  prepareImageForScanning,
  normalizeImageForScan,
  serializeHistoryToCsv,
  getHistoryTagLabel,
  generateLocalQRSvg
} from '../react/scanner/scannerUtils';

describe('parseQRContent Parser', () => {
  it('correctly parses WiFi payloads', () => {
    const wifiRaw = 'WIFI:S:MyHomeNetwork;T:WPA;P:SuperSecretPass123;H:false;;';
    const parsed = parseQRContent(wifiRaw);
    expect(parsed.type).toBe('wifi');
    expect(parsed.wifi?.ssid).toBe('MyHomeNetwork');
    expect(parsed.wifi?.password).toBe('SuperSecretPass123');
    expect(parsed.wifi?.authType).toBe('WPA');
    expect(parsed.wifi?.hidden).toBe(false);
  });

  it('correctly parses WiFi payloads with escaped colons and semicolons', () => {
    const raw = 'WIFI:S:Guest\\;Office\\:Main;T:WPA;P:Super\\;Secret\\:2026;H:true;;';
    const parsed = parseQRContent(raw);
    expect(parsed.type).toBe('wifi');
    expect(parsed.wifi?.ssid).toBe('Guest;Office:Main');
    expect(parsed.wifi?.password).toBe('Super;Secret:2026');
    expect(parsed.wifi?.authType).toBe('WPA');
    expect(parsed.wifi?.hidden).toBe(true);
  });

  it('correctly parses vCard contacts', () => {
    const vcardRaw = `BEGIN:VCARD
VERSION:3.0
FN:Jane Doe
TEL:+1-555-123-4567
EMAIL:jane@example.com
ORG:Tech Corp
TITLE:CTO
URL:https://example.com
END:VCARD`;
    const parsed = parseQRContent(vcardRaw);
    expect(parsed.type).toBe('vcard');
    expect(parsed.vcard?.name).toBe('Jane Doe');
    expect(parsed.vcard?.phone).toBe('+1-555-123-4567');
    expect(parsed.vcard?.email).toBe('jane@example.com');
    expect(parsed.vcard?.org).toBe('Tech Corp');
    expect(parsed.vcard?.title).toBe('CTO');
  });

  it('correctly parses HTTPS URLs', () => {
    const urlRaw = 'https://generatecustomqr.com/qr-code-scanner';
    const parsed = parseQRContent(urlRaw);
    expect(parsed.type).toBe('url');
    expect(parsed.domain).toBe('generatecustomqr.com');
    expect(parsed.isHttps).toBe(true);
    expect(parsed.url).toBe(urlRaw);
  });

  it('correctly parses email mailto: and MATMSG:', () => {
    const mailtoRaw = 'mailto:support@generatecustomqr.com?subject=Hello%20Team&body=Help%20me';
    const parsed = parseQRContent(mailtoRaw);
    expect(parsed.type).toBe('email');
    expect(parsed.email?.to).toBe('support@generatecustomqr.com');
    expect(parsed.email?.subject).toBe('Hello Team');

    const matmsgRaw = 'MATMSG:TO:test@example.com;SUB:Testing;BODY:Message text;;';
    const parsedMatmsg = parseQRContent(matmsgRaw);
    expect(parsedMatmsg.type).toBe('email');
    expect(parsedMatmsg.email?.to).toBe('test@example.com');
    expect(parsedMatmsg.email?.subject).toBe('Testing');
  });

  it('correctly parses phone numbers', () => {
    const telRaw = 'tel:+1234567890';
    const parsed = parseQRContent(telRaw);
    expect(parsed.type).toBe('phone');
    expect(parsed.phone?.number).toBe('+1234567890');
  });

  it('correctly parses SMS messages', () => {
    const smsRaw = 'smsto:+1987654321:Hello there!';
    const parsed = parseQRContent(smsRaw);
    expect(parsed.type).toBe('sms');
    expect(parsed.sms?.number).toBe('+1987654321');
    expect(parsed.sms?.message).toBe('Hello there!');
  });

  it('correctly parses geo coordinates', () => {
    const geoRaw = 'geo:37.7749,-122.4194';
    const parsed = parseQRContent(geoRaw);
    expect(parsed.type).toBe('geo');
    expect(parsed.geo?.lat).toBe('37.7749');
    expect(parsed.geo?.lng).toBe('-122.4194');
    expect(parsed.geo?.mapsUrl).toContain('37.7749,-122.4194');
  });

  it('correctly parses calendar events', () => {
    const eventRaw = `BEGIN:VEVENT
SUMMARY:Product Launch Keynote
LOCATION:San Francisco, CA
DESCRIPTION:Annual developer conference
DTSTART:20260901T090000Z
DTEND:20260901T170000Z
END:VEVENT`;
    const parsed = parseQRContent(eventRaw);
    expect(parsed.type).toBe('event');
    expect(parsed.event?.summary).toBe('Product Launch Keynote');
    expect(parsed.event?.location).toBe('San Francisco, CA');
  });

  it('correctly parses WhatsApp chat links (wa.me and api.whatsapp.com)', () => {
    const waRaw = 'https://wa.me/15551234567?text=Hello%20there!';
    const parsed = parseQRContent(waRaw);
    expect(parsed.type).toBe('whatsapp');
    expect(parsed.whatsapp?.phone).toBe('15551234567');
    expect(parsed.whatsapp?.message).toBe('Hello there!');
    expect(parsed.whatsapp?.chatUrl).toContain('wa.me/15551234567');

    const waApiRaw = 'https://api.whatsapp.com/send?phone=919876543210&text=Booking%20Inquiry';
    const parsedApi = parseQRContent(waApiRaw);
    expect(parsedApi.type).toBe('whatsapp');
    expect(parsedApi.whatsapp?.phone).toBe('919876543210');
    expect(parsedApi.whatsapp?.message).toBe('Booking Inquiry');
  });

  it('correctly evaluates URL safety reports', () => {
    const httpsUrl = 'https://generatecustomqr.com';
    const httpsParsed = parseQRContent(httpsUrl);
    expect(httpsParsed.safety?.status).toBe('safe');
    expect(httpsParsed.safety?.badgeLabel).toBe('Secure HTTPS');

    const httpUrl = 'http://unsecured-domain.com/login';
    const httpParsed = parseQRContent(httpUrl);
    expect(httpParsed.safety?.status).toBe('warning');
    expect(httpParsed.safety?.badgeLabel).toBe('HTTP Unencrypted');

    const shortenerUrl = 'https://bit.ly/3xY9z';
    const shortenerParsed = parseQRContent(shortenerUrl);
    expect(shortenerParsed.safety?.status).toBe('warning');
    expect(shortenerParsed.safety?.badgeLabel).toBe('URL Shortener');
  });

  it('correctly parses Google Maps web links', () => {
    const mapsRaw = 'https://maps.google.com/?q=40.7128,-74.0060';
    const parsed = parseQRContent(mapsRaw);
    expect(parsed.type).toBe('geo');
    expect(parsed.geo?.mapsUrl).toBe(mapsRaw);
  });

  it('correctly falls back to plain text for generic content', () => {
    const textRaw = 'Just some random free-form notes or serial number SN-998271';
    const parsed = parseQRContent(textRaw);
    expect(parsed.type).toBe('text');
    expect(parsed.raw).toBe(textRaw);
  });

  it('generates localized creator URLs for non-English locales', () => {
    expect(getCreatorUrl('https://example.com', 'en')).toBe('/?text=https%3A%2F%2Fexample.com');
    expect(getCreatorUrl('https://example.com', 'de')).toBe('/de/?text=https%3A%2F%2Fexample.com');
    expect(getCreatorUrl('https://example.com', 'es')).toBe('/es/?text=https%3A%2F%2Fexample.com');
    expect(getCreatorUrl('https://example.com', 'pt')).toBe('/pt/?text=https%3A%2F%2Fexample.com');
    expect(getCreatorUrl('https://example.com', 'tr')).toBe('/tr/?text=https%3A%2F%2Fexample.com');
    expect(getCreatorUrl(null, 'de')).toBe('/de/');
    expect(getCreatorUrl(null, 'en')).toBe('/');
  });

  it('provides structured translation keys for URL safety status and reasons', () => {
    const insecureUrl = 'http://192.168.1.1/admin';
    const parsed = parseQRContent(insecureUrl);
    expect(parsed.safety?.badgeLabelKey).toBe('scanner.safety.cautionUnverified');
    expect(parsed.safety?.reasonKeys).toContain('scanner.safety.unencryptedHttp');
    expect(parsed.safety?.reasonKeys).toContain('scanner.safety.directIp');
  });

  it('flags Quishing threats: @ credential spoofing, Punycode IDN, executable downloads, and ports', () => {
    const spoofed = evaluateURLSafety('https://trusted-bank.com@evil.example/signin');
    expect(spoofed.status).toBe('caution');
    expect(spoofed.reasonKeys).toContain('scanner.safety.userinfoCreds');

    const punycode = evaluateURLSafety('https://xn--pple-43d.com/account');
    expect(punycode.status).toBe('warning');
    expect(punycode.reasonKeys).toContain('scanner.safety.punycodeDomain');

    const apk = evaluateURLSafety('https://cdn.example.org/payload/update.apk');
    expect(apk.status).toBe('caution');
    expect(apk.reasonKeys).toContain('scanner.safety.executableDownload');

    const portUrl = evaluateURLSafety('https://example.com:8443/panel');
    expect(portUrl.status).toBe('warning');
    expect(portUrl.reasonKeys).toContain('scanner.safety.nonStandardPort');

    const shortener = evaluateURLSafety('https://rebrand.ly/promo1');
    expect(shortener.status).toBe('warning');
    expect(shortener.isShortener).toBe(true);
  });

  it('correctly parses 2FA otpauth:// payloads without leaking secrets in title', () => {
    const raw = 'otpauth://totp/GitHub:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=GitHub&digits=6&period=30';
    const parsed = parseQRContent(raw);
    expect(parsed.type).toBe('otpauth');
    expect(parsed.title).toBe('GitHub');
    expect(parsed.otpauth?.method).toBe('totp');
    expect(parsed.otpauth?.issuer).toBe('GitHub');
    expect(parsed.otpauth?.account).toBe('alice@example.com');
    expect(parsed.otpauth?.secret).toBe('JBSWY3DPEHPK3PXP');
  });

  it('correctly parses UPI and cryptocurrency payment payloads', () => {
    const upiRaw = 'upi://pay?pa=studio@upi&pn=Vector%20Lab&am=450.00&cu=INR&tn=Print%20Order';
    const parsedUpi = parseQRContent(upiRaw);
    expect(parsedUpi.type).toBe('payment');
    expect(parsedUpi.payment?.scheme).toBe('upi');
    expect(parsedUpi.payment?.recipient).toBe('studio@upi');
    expect(parsedUpi.payment?.name).toBe('Vector Lab');
    expect(parsedUpi.payment?.amount).toBe('450.00');
    expect(parsedUpi.payment?.currency).toBe('INR');
    expect(parsedUpi.payment?.note).toBe('Print Order');

    const btcRaw = 'bitcoin:bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh?amount=0.025&label=Deposit';
    const parsedBtc = parseQRContent(btcRaw);
    expect(parsedBtc.type).toBe('payment');
    expect(parsedBtc.payment?.scheme).toBe('bitcoin');
    expect(parsedBtc.payment?.currency).toBe('BTC');
    expect(parsedBtc.payment?.amount).toBe('0.025');
  });

  it('honors explicit detected symbology formats for alphanumeric barcodes', () => {
    const parsed = parseQRContent('SKU-90210-BLK', 'CODE_128');
    expect(parsed.type).toBe('barcode');
    expect(parsed.format).toBe('CODE_128');
    expect(parsed.barcode?.format).toBe('Code 128');
    expect(parsed.barcode?.code).toBe('SKU-90210-BLK');
  });

  it('decodes global EMVCo TLV retail payment payloads cleanly', () => {
    const emvco =
      '00020101021126300014br.gov.bcb.pix010812345678520400005303986540519.505802BR5911Cafe Vector6009Sao Paulo6304ABCD';
    const parsed = parseQRContent(emvco);
    expect(parsed.type).toBe('payment');
    expect(parsed.payment?.scheme).toBe('emvco');
    expect(parsed.payment?.name).toBe('Cafe Vector');
    expect(parsed.payment?.recipient).toBe('Sao Paulo, BR');
    expect(parsed.payment?.amount).toBe('19.50');
    expect(parsed.payment?.currency).toBe('BRL');
  });

  it('detects valid structured JSON and falls back cleanly on malformed JSON', () => {
    const parsed = parseQRContent('{"service":"vector","version":2}');
    expect(parsed.type).toBe('text');
    expect(parsed.isJson).toBe(true);
    expect(parsed.formattedJson).toContain('\n  "service": "vector"');
    expect(getHistoryTagLabel('text', undefined, true)).toBe('JSON');

    const malformed = parseQRContent('{not-valid-json');
    expect(malformed.type).toBe('text');
    expect(malformed.isJson).toBeUndefined();
  });
});

describe('prepareImageForScanning Pre-Scaler', () => {
  beforeEach(() => {
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    }
    if (!globalThis.URL.revokeObjectURL) {
      globalThis.URL.revokeObjectURL = vi.fn();
    }
  });

  it('bypasses non-image files immediately', async () => {
    const textFile = new File(['hello world'], 'notes.txt', { type: 'text/plain' });
    const result = await prepareImageForScanning(textFile);
    expect(result).toBe(textFile);
  });

  it('leaves already compact images untouched when w and h <= maxDim', async () => {
    const originalImage = globalThis.Image;
    try {
      class MockImage {
        width = 800;
        height = 600;
        naturalWidth = 800;
        naturalHeight = 600;
        onload: (() => void) | null = null;
        set src(_val: string) {
          setTimeout(() => this.onload && this.onload(), 0);
        }
      }
      (globalThis as any).Image = MockImage;

      const imgFile = new File(['dummy bytes'], 'small_qr.png', { type: 'image/png' });
      const result = await prepareImageForScanning(imgFile, 1440);
      expect(result).toBe(imgFile);
    } finally {
      globalThis.Image = originalImage;
    }
  });

  it('scales down oversized images to within maxDim', async () => {
    const originalImage = globalThis.Image;
    const originalCreateElement = document.createElement.bind(document);

    try {
      class MockImage {
        width = 4000;
        height = 3000;
        naturalWidth = 4000;
        naturalHeight = 3000;
        onload: (() => void) | null = null;
        set src(_val: string) {
          setTimeout(() => this.onload && this.onload(), 0);
        }
      }
      (globalThis as any).Image = MockImage;

      let drawCalls: any[] = [];
      let canvasW = 0;
      let canvasH = 0;

      vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
        if (tagName === 'canvas') {
          const mockCanvas: any = {
            set width(val: number) { canvasW = val; },
            get width() { return canvasW; },
            set height(val: number) { canvasH = val; },
            get height() { return canvasH; },
            getContext: () => ({
              drawImage: (...args: any[]) => drawCalls.push(args),
              imageSmoothingEnabled: false,
              imageSmoothingQuality: 'low'
            }),
            toBlob: (cb: (blob: Blob | null) => void) => {
              cb(new Blob(['mock-png-bytes'], { type: 'image/png' }));
            }
          };
          return mockCanvas;
        }
        return originalCreateElement(tagName);
      });

      const hugeFile = new File(['huge bytes'], 'camera_photo.jpg', { type: 'image/jpeg' });
      const result = await prepareImageForScanning(hugeFile, 1440);

      expect(result).not.toBe(hugeFile);
      expect(result.name).toBe('camera_photo_scaled.png');
      expect(result.type).toBe('image/png');
      expect(canvasW).toBe(1440);
      expect(canvasH).toBe(1080); // 3000 * (1440 / 4000) = 1080
      expect(drawCalls.length).toBe(1);
    } finally {
      globalThis.Image = originalImage;
      vi.restoreAllMocks();
    }
  });

  it('handles image load error gracefully by returning the original file', async () => {
    const originalImage = globalThis.Image;
    try {
      class FailingImage {
        onerror: (() => void) | null = null;
        set src(_val: string) {
          setTimeout(() => this.onerror && this.onerror(), 0);
        }
      }
      (globalThis as any).Image = FailingImage;

      const corruptFile = new File(['corrupt bytes'], 'broken.jpg', { type: 'image/jpeg' });
      const result = await prepareImageForScanning(corruptFile, 1440);
      expect(result).toBe(corruptFile);
    } finally {
      globalThis.Image = originalImage;
    }
  });
});

describe('Scanner Utils Helpers', () => {
  it('maps parsed types to concise monospace history tags', () => {
    expect(getHistoryTagLabel('url')).toBe('URL');
    expect(getHistoryTagLabel('whatsapp')).toBe('wa.me');
    expect(getHistoryTagLabel('wifi')).toBe('WPA');
    expect(getHistoryTagLabel('vcard')).toBe('.vcf');
    expect(getHistoryTagLabel('event')).toBe('.ics');
    expect(getHistoryTagLabel('geo')).toBe('GPS');
    expect(getHistoryTagLabel('otpauth')).toBe('2FA');
    expect(getHistoryTagLabel('payment')).toBe('PAY');
    expect(getHistoryTagLabel('barcode', 'CODE_128')).toBe('Code 128');
    expect(getHistoryTagLabel('text')).toBe('RAW');
  });

  it('composites onto white background and pads synthetic quiet zone in normalizeImageForScan', async () => {
    const originalImage = globalThis.Image;
    const originalCreateElement = document.createElement.bind(document);

    try {
      class MockImage {
        width = 400;
        height = 400;
        naturalWidth = 400;
        naturalHeight = 400;
        onload: (() => void) | null = null;
        set src(_val: string) {
          setTimeout(() => this.onload && this.onload(), 0);
        }
      }
      (globalThis as any).Image = MockImage;

      let fillRectCalls: any[] = [];
      let drawCalls: any[] = [];
      let canvasW = 0;
      let canvasH = 0;

      vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
        if (tagName === 'canvas') {
          const mockCanvas: any = {
            set width(val: number) { canvasW = val; },
            get width() { return canvasW; },
            set height(val: number) { canvasH = val; },
            get height() { return canvasH; },
            getContext: () => ({
              fillStyle: '',
              filter: 'none',
              imageSmoothingEnabled: false,
              imageSmoothingQuality: 'low',
              fillRect: (...args: any[]) => fillRectCalls.push(args),
              drawImage: (...args: any[]) => drawCalls.push(args)
            }),
            toBlob: (cb: (blob: Blob | null) => void) => {
              cb(new Blob(['padded-png'], { type: 'image/png' }));
            }
          };
          return mockCanvas;
        }
        return originalCreateElement(tagName);
      });

      const file = new File(['png-bytes'], 'tight.png', { type: 'image/png' });
      const res = await normalizeImageForScan(file, {
        maxDim: 1000,
        quietZonePx: 32,
        cropRect: { x: 0.25, y: 0.25, width: 0.5, height: 0.5 }
      });

      expect(res.name).toBe('tight_crop_padded.png');
      expect(canvasW).toBe(200 + 64);
      expect(canvasH).toBe(200 + 64);
      expect(fillRectCalls[0]).toEqual([0, 0, 264, 264]);
      expect(drawCalls[0]).toEqual([expect.any(MockImage), 100, 100, 200, 200, 32, 32, 200, 200]);
    } finally {
      globalThis.Image = originalImage;
      vi.restoreAllMocks();
    }
  });

  it('generates standalone vector SVG markup locally', () => {
    const svg = generateLocalQRSvg('https://generatecustomqr.com');
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('fill="#000000"');
  });

  it('neutralizes spreadsheet formula injection in CSV history exports', () => {
    const csv = serializeHistoryToCsv([
      {
        id: '1',
        raw: '=CMD|" /C calc"!A0',
        type: 'text',
        title: '@SUM(A1)',
        timestamp: 1700000000000
      }
    ]);
    expect(csv).toContain('"\'=CMD|"" /C calc""!A0"');
    expect(csv).toContain('"\'@SUM(A1)"');
  });

  it('swaps oriented canvas dimensions for 90-degree rotated normalizeImageForScan', async () => {
    const originalImage = globalThis.Image;
    const originalCreateElement = document.createElement.bind(document);

    try {
      class MockImage {
        width = 600;
        height = 300;
        naturalWidth = 600;
        naturalHeight = 300;
        onload: (() => void) | null = null;
        set src(_val: string) {
          setTimeout(() => this.onload && this.onload(), 0);
        }
      }
      (globalThis as any).Image = MockImage;

      const createdSizes: Array<{ w: number; h: number }> = [];
      vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
        if (tagName === 'canvas') {
          let cw = 0;
          let ch = 0;
          const mockCanvas: any = {
            set width(val: number) { cw = val; },
            get width() { return cw; },
            set height(val: number) { ch = val; createdSizes.push({ w: cw, h: ch }); },
            get height() { return ch; },
            getContext: () => ({
              fillStyle: '',
              filter: 'none',
              imageSmoothingEnabled: false,
              imageSmoothingQuality: 'low',
              fillRect: vi.fn(),
              translate: vi.fn(),
              rotate: vi.fn(),
              drawImage: vi.fn()
            }),
            toBlob: (cb: (blob: Blob | null) => void) => {
              cb(new Blob(['rot-png'], { type: 'image/png' }));
            }
          };
          return mockCanvas;
        }
        return originalCreateElement(tagName);
      });

      const file = new File(['png-bytes'], 'wide.png', { type: 'image/png' });
      await normalizeImageForScan(file, { maxDim: 1200, quietZonePx: 32, rotateDeg: 90 });

      expect(createdSizes).toContainEqual({ w: 300, h: 600 });
      expect(createdSizes).toContainEqual({ w: 364, h: 664 });
    } finally {
      globalThis.Image = originalImage;
      vi.restoreAllMocks();
    }
  });

  it('decodes European EPC SEPA GiroCode and Swiss QR-Bill payment invoices', () => {
    const epcRaw = [
      'BCD',
      '002',
      '1',
      'SCT',
      'COBADEFFXXX',
      'Studio Vector GmbH',
      'DE89370400440532013000',
      'EUR149.90',
      '',
      '',
      'Invoice #INV-2026-44'
    ].join('\n');
    const epcParsed = parseQRContent(epcRaw);
    expect(epcParsed.type).toBe('payment');
    expect(epcParsed.payment?.scheme).toBe('epc');
    expect(epcParsed.payment?.name).toBe('Studio Vector GmbH');
    expect(epcParsed.payment?.recipient).toBe('DE89370400440532013000');
    expect(epcParsed.payment?.amount).toBe('149.90');
    expect(epcParsed.payment?.currency).toBe('EUR');
    expect(epcParsed.payment?.note).toBe('Invoice #INV-2026-44');

    const swissLines = Array(31).fill('');
    swissLines[0] = 'SPC';
    swissLines[1] = '0200';
    swissLines[2] = '1';
    swissLines[3] = 'CH4431999123000889012';
    swissLines[5] = 'Helvetia Print AG';
    swissLines[18] = '320.50';
    swissLines[19] = 'CHF';
    swissLines[28] = 'QRR-990123';
    swissLines[29] = 'Design Retainer';
    const swissParsed = parseQRContent(swissLines.join('\n'));
    expect(swissParsed.type).toBe('payment');
    expect(swissParsed.payment?.scheme).toBe('swiss');
    expect(swissParsed.payment?.name).toBe('Helvetia Print AG');
    expect(swissParsed.payment?.currency).toBe('CHF');
    expect(swissParsed.payment?.amount).toBe('320.50');
    expect(swissParsed.payment?.note).toContain('Design Retainer');
  });

  it('generates structured Studio round-trip URLs and infers query content types', () => {
    expect(getCreatorUrl('WIFI:S:Lab;T:WPA;P:pass;;', 'de', 'wifi')).toBe(
      '/de/?text=WIFI%3AS%3ALab%3BT%3AWPA%3BP%3Apass%3B%3B&type=wifi'
    );
    expect(getCreatorUrl('geo:47.3769,8.5417', 'en', 'geo')).toBe(
      '/?text=geo%3A47.3769%2C8.5417&type=location'
    );
    expect(getCreatorUrl('upi://pay?pa=lab@upi', 'en', 'payment', 'upi')).toBe(
      '/?text=upi%3A%2F%2Fpay%3Fpa%3Dlab%40upi&type=upi'
    );

    expect(inferStudioContentType('WIFI:S:Office;T:WPA;P:secret;;')).toBe('wifi');
    expect(inferStudioContentType('BEGIN:VCARD\nVERSION:3.0\nFN:Ada\nEND:VCARD')).toBe('vcard');
    expect(inferStudioContentType('geo:12.34,56.78')).toBe('location');
    expect(inferStudioContentType('https://wa.me/15551234567')).toBe('whatsapp');
    expect(inferStudioContentType('hello world', 'invalid_type')).toBe('text');
    expect(inferStudioContentType('hello world', 'email')).toBe('email');
  });
});


