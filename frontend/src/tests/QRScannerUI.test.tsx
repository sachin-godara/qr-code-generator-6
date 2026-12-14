import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import QRScannerApp from '../react/scanner/QRScannerApp';
import { locales } from '../i18n/config';
import { dictionaries } from '../i18n/utils';
import * as qrApi from '../services/qrApi';
import * as pdfScanner from '../react/scanner/pdfScanner';
import * as scannerUtils from '../react/scanner/scannerUtils';

vi.mock('../react/scanner/pdfScanner', () => ({
  renderPdfPagesToImageFiles: vi.fn().mockRejectedValue(new Error('PDF parsing failed locally'))
}));

// Mock html5-qrcode so JSDOM tests run cleanly without camera hardware
vi.mock('html5-qrcode', () => {
  class MockHtml5Qrcode {
    getState() {
      return 1;
    }
    start = vi.fn().mockRejectedValue(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' }));
    stop = vi.fn().mockResolvedValue(undefined);
    scanFile = vi.fn().mockRejectedValue(new Error('Not decoded'));
    static getCameras = vi.fn().mockResolvedValue([]);
  }
  return {
    Html5Qrcode: MockHtml5Qrcode,
    Html5QrcodeSupportedFormats: {
      QR_CODE: 0,
      DATA_MATRIX: 1,
      AZTEC: 2,
      EAN_13: 3,
      EAN_8: 4,
      UPC_A: 5,
      UPC_E: 6,
      CODE_128: 7,
      CODE_39: 8
    }
  };
});

describe('QRScannerApp UI & Localization', () => {
  const originalImage = globalThis.Image;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    }
    if (!globalThis.URL.revokeObjectURL) {
      globalThis.URL.revokeObjectURL = vi.fn();
    }
    class MockImage {
      width = 400;
      height = 400;
      naturalWidth = 400;
      naturalHeight = 400;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        setTimeout(() => this.onload && this.onload(), 0);
      }
    }
    (globalThis as any).Image = MockImage;
  });

  afterEach(() => {
    globalThis.Image = originalImage;
  });

  it('renders upload dropzone with zero leaked translation keys across all 5 locales', () => {
    for (const loc of locales) {
      const { unmount } = render(<QRScannerApp locale={loc} />);
      expect(document.body.textContent).not.toContain('scanner.');
      expect(document.body.textContent).not.toContain('studio.');
      unmount();
    }
  });

  it('has complete key parity across all 5 locale dictionaries for scanner UI', () => {
    const enScanner = (dictionaries.en as any).scanner;
    const flattenKeys = (obj: Record<string, any>, prefix = ''): string[] => {
      return Object.entries(obj).flatMap(([k, v]) => {
        const next = prefix ? `${prefix}.${k}` : k;
        return typeof v === 'object' && v !== null ? flattenKeys(v, next) : [next];
      });
    };

    const requiredKeys = flattenKeys(enScanner);
    for (const loc of locales) {
      const locKeys = new Set(flattenKeys((dictionaries[loc] as any).scanner));
      const missing = requiredKeys.filter((k) => !locKeys.has(k));
      expect(missing, `Missing scanner keys in ${loc}`).toEqual([]);
    }
  });

  it('decodes Website sample into clean minimal result view without bloated export cards', () => {
    render(<QRScannerApp locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Website' }));

    expect(screen.getByText('Open Website Link')).toBeInTheDocument();
    expect(screen.getByText('Copy Content')).toBeInTheDocument();
    expect(screen.getByText('Scan another')).toBeInTheDocument();
    expect(screen.getByText('Save QR:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PNG' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SVG' })).toBeInTheDocument();
    expect(screen.getByText('Open in QR Studio')).toBeInTheDocument();
    expect(screen.queryByText('Export Decoded QR')).not.toBeInTheDocument();
    expect(screen.queryByText('Decoded Successfully')).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain('scanner.');
  });

  it('renders Share Result only when navigator.share is available', () => {
    const origShare = (navigator as any).share;
    (navigator as any).share = vi.fn().mockResolvedValue(undefined);
    try {
      render(<QRScannerApp locale="en" />);
      fireEvent.click(screen.getByRole('button', { name: 'Website' }));
      expect(screen.getByRole('button', { name: 'Share Result' })).toBeInTheDocument();
    } finally {
      (navigator as any).share = origShare;
    }
  });

  it('decodes Wi-Fi sample and toggles password visibility cleanly', () => {
    render(<QRScannerApp locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Wi-Fi' }));

    expect(screen.getByText('StudioGuest_5G')).toBeInTheDocument();
    expect(screen.getByText('••••••••••••')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByText('vector-grid-2026')).toBeInTheDocument();
  });

  it('decodes vCard sample and shows contact card download CTA', () => {
    render(<QRScannerApp locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'vCard' }));

    expect(screen.getByText('Mina Keller')).toBeInTheDocument();
    expect(screen.getByText('Download Contact Card')).toBeInTheDocument();
  });

  it('tracks scan history and allows clearing history cleanly', () => {
    render(<QRScannerApp locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Website' }));

    const historyTab = screen.getByRole('tab', { name: /History/i });
    fireEvent.click(historyTab);
    expect(screen.getByText(/Recent Decodes/i)).toBeInTheDocument();
    expect(screen.getByText('https://generatecustomqr.com/how-to-use', { selector: 'p' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear All/i }));
    expect(screen.getByText('No decoded items yet')).toBeInTheDocument();
  });

  it('switches to camera tab cleanly', () => {
    render(<QRScannerApp locale="en" />);
    fireEvent.click(screen.getByRole('tab', { name: /Scan Camera/i }));

    expect(screen.getByText('Camera feed ready for permission')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enable Camera/i })).toBeInTheDocument();
  });

  it('respects Local-only toggle by skipping backend scan fallback until explicitly retried', async () => {
    const spyBackend = vi
      .spyOn(qrApi, 'scanQRImageDetailedBackend')
      .mockResolvedValue([{ rawValue: 'https://recovered.example', format: 'QR_CODE' }]);

    const { container } = render(<QRScannerApp locale="en" />);
    const localToggle = screen.getByRole('switch', { name: 'Local-only' });
    fireEvent.click(localToggle);
    expect(localToggle).toHaveAttribute('aria-checked', 'true');

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(['unreadable'], 'blur.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(screen.getByText('Could Not Read QR Code')).toBeInTheDocument();
    });

    expect(spyBackend).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Crop QR region' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try deep server scan' }));
    await waitFor(() => {
      expect(spyBackend).toHaveBeenCalledTimes(1);
      expect(screen.getByText('recovered.example')).toBeInTheDocument();
    });
  });

  it('renders multi-QR selector pill strip when backend returns multiple codes', async () => {
    vi.spyOn(qrApi, 'scanQRImageDetailedBackend').mockResolvedValue([
      { rawValue: 'https://first.example', format: 'QR_CODE' },
      { rawValue: 'otpauth://totp/Acme:dev@acme.test?secret=ABCDEF123456&issuer=Acme', format: 'QR_CODE' }
    ]);

    const { container } = render(<QRScannerApp locale="en" />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['multi'], 'multi.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('2 codes found')).toBeInTheDocument();
    });

    expect(screen.getByText('first.example')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Code 2' }));

    expect(screen.getByRole('heading', { name: 'Acme' })).toBeInTheDocument();
    expect(screen.getByText('••••••••••••')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show secret' }));
    expect(screen.getByText('ABCDEF123456')).toBeInTheDocument();
  });

  it('opens inline region cropper when Crop QR region is clicked', async () => {
    vi.spyOn(qrApi, 'scanQRImageDetailedBackend').mockRejectedValue(new Error('No code'));

    const { container } = render(<QRScannerApp locale="en" />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['screenshot'], 'screen.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Crop QR region' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crop QR region' }));
    expect(screen.getByText('Drag to select only the QR code or barcode area')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scan selection' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Could Not Read QR Code')).toBeInTheDocument();
  });

  it('resolves shortened URLs only when user clicks Check destination', async () => {
    const resolveSpy = vi.spyOn(qrApi, 'resolveShortUrlBackend').mockResolvedValue({
      finalUrl: 'https://verified.example.org/docs',
      hops: ['https://bit.ly/demo', 'https://verified.example.org/docs'],
      hopCount: 1
    });

    vi.spyOn(qrApi, 'scanQRImageDetailedBackend').mockResolvedValue([
      { rawValue: 'https://bit.ly/demo', format: 'QR_CODE' }
    ]);

    const { container } = render(<QRScannerApp locale="en" />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['qr'], 'short.png', { type: 'image/png' })] } });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Check destination' })).toBeInTheDocument();
    });

    expect(resolveSpy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Check destination' }));

    await waitFor(() => {
      expect(screen.getByText('https://verified.example.org/docs')).toBeInTheDocument();
    });
    expect(resolveSpy).toHaveBeenCalledWith('https://bit.ly/demo');
  });

  it('requires explicit confirmation for PDF scans in Local-only mode and shows page badge', async () => {
    const spyBackend = vi.spyOn(qrApi, 'scanQRImageDetailedBackend').mockResolvedValue([
      { rawValue: 'https://ticket.example/pass-1', format: 'QR_CODE', page: 1 },
      { rawValue: 'https://ticket.example/pass-2', format: 'QR_CODE', page: 2 }
    ]);

    const { container } = render(<QRScannerApp locale="en" />);
    fireEvent.click(screen.getByRole('switch', { name: 'Local-only' }));

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const pdfFile = new File(['%PDF-1.4 mock'], 'boarding.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [pdfFile] } });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scan PDF via server' })).toBeInTheDocument();
    });
    expect(spyBackend).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Scan PDF via server' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Page 2 · Code 2' })).toBeInTheDocument();
    });
  });

  it('decodes multi-page PDF locally via pdfScanner without calling backend', async () => {
    const origBarcodeDetector = (window as any).BarcodeDetector;
    const origCreateImageBitmap = globalThis.createImageBitmap;
    (window as any).BarcodeDetector = class {};
    (globalThis as any).createImageBitmap = vi.fn().mockResolvedValue({ close: vi.fn() });

    try {
      const spyBackend = vi.spyOn(qrApi, 'scanQRImageDetailedBackend');
      const spyPdfRender = vi.spyOn(pdfScanner, 'renderPdfPagesToImageFiles');
      spyPdfRender.mockClear();
      spyPdfRender.mockResolvedValueOnce([
        new File(['p1'], 'local-ticket-page-1.png', { type: 'image/png' }),
        new File(['p2'], 'local-ticket-page-2.png', { type: 'image/png' })
      ]);
      const spyNative = vi
        .spyOn(scannerUtils, 'detectBarcodesNative')
        .mockResolvedValueOnce([{ rawValue: 'https://local-pdf.example/pass-1', format: 'QR_CODE' }])
        .mockResolvedValueOnce([{ rawValue: 'https://local-pdf.example/pass-2', format: 'QR_CODE' }]);

      const { container } = render(<QRScannerApp locale="en" />);
      fireEvent.click(screen.getByRole('switch', { name: 'Local-only' }));

      const input = container.querySelector('input[type="file"]') as HTMLInputElement;
      const pdfFile = new File(['%PDF-1.4 local'], 'local-ticket.pdf', { type: 'application/pdf' });
      fireEvent.change(input, { target: { files: [pdfFile] } });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Page 2 · Code 2' })).toBeInTheDocument();
      });
      expect(spyPdfRender).toHaveBeenCalledTimes(1);
      expect(spyNative).toHaveBeenCalledTimes(2);
      expect(spyBackend).not.toHaveBeenCalled();
      expect(screen.getByText('https://local-pdf.example/pass-1')).toBeInTheDocument();
    } finally {
      (window as any).BarcodeDetector = origBarcodeDetector;
      (globalThis as any).createImageBitmap = origCreateImageBitmap;
    }
  });

  it('filters history with search input and exports CSV safely', () => {
    localStorage.setItem(
      'genqr_scan_history_v1',
      JSON.stringify([
        { id: '1', raw: 'https://alpha.example', type: 'url', title: 'alpha.example', timestamp: 1700000004000 },
        { id: '2', raw: 'https://beta.example', type: 'url', title: 'beta.example', timestamp: 1700000003000 },
        { id: '3', raw: 'https://gamma.example', type: 'url', title: 'gamma.example', timestamp: 1700000002000 },
        { id: '4', raw: 'https://delta.example', type: 'url', title: 'delta.example', timestamp: 1700000001000 }
      ])
    );

    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<QRScannerApp locale="en" />);

    fireEvent.click(screen.getByRole('tab', { name: /History/i }));
    const searchInput = screen.getByPlaceholderText('Filter history...');
    fireEvent.change(searchInput, { target: { value: 'beta' } });

    expect(screen.getByText('beta.example')).toBeInTheDocument();
    expect(screen.queryByText('alpha.example')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
  });

  it('provides Rotate 90° and Invert toggles inside RegionCropOverlay', async () => {
    vi.spyOn(qrApi, 'scanQRImageDetailedBackend').mockRejectedValue(new Error('No code'));

    const { container } = render(<QRScannerApp locale="en" />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['img'], 'sideways.png', { type: 'image/png' })] } });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Crop QR region' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crop QR region' }));
    const invertBtn = screen.getByRole('button', { name: 'Invert' });
    expect(invertBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(invertBtn);
    expect(invertBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Rotate 90°' })).toBeInTheDocument();
  });

  it('decodes pasted plain JSON text and switches Formatted / Raw views', async () => {
    render(<QRScannerApp locale="en" />);
    fireEvent.paste(window, {
      clipboardData: {
        items: [],
        getData: () => '{"app":"qr-studio","ok":true}'
      }
    });

    await waitFor(() => {
      expect(screen.getByText('JSON')).toBeInTheDocument();
    });
    expect(screen.getByText(/"app": "qr-studio"/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Raw' }));
    expect(screen.getByText('{"app":"qr-studio","ok":true}')).toBeInTheDocument();
  });

  it('passes structured type to Open in QR Studio link and supports Escape shortcut reset', async () => {
    render(<QRScannerApp locale="de" />);
    fireEvent.click(screen.getByRole('button', { name: 'WLAN' }));

    const studioLink = screen.getByRole('link', { name: /Im QR-Studio öffnen/i });
    expect(studioLink.getAttribute('href')).toContain('/de/?text=');
    expect(studioLink.getAttribute('href')).toContain('&type=wifi');

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Dateien Durchsuchen' })).toBeInTheDocument();
    });
  });

  it('renders Ready to decode standby state initially and keeps preview side-by-side on decode', () => {
    render(<QRScannerApp locale="en" />);
    expect(screen.getByRole('heading', { name: 'Ready to decode' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Website' }));

    expect(screen.getByRole('button', { name: 'Replace file' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(screen.getByText('sample-website.svg')).toBeInTheDocument();
    expect(screen.getByText('Open Website Link')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('button', { name: 'Browse Files' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ready to decode' })).toBeInTheDocument();
  });

  it('decodes EAN-13 sample into structured barcode result with preview', () => {
    render(<QRScannerApp locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'EAN-13' }));

    expect(screen.getByText('sample-ean13.svg')).toBeInTheDocument();
    expect(screen.getByText('4006381333931')).toBeInTheDocument();
    expect(screen.getByText('Search Product')).toBeInTheDocument();
  });

  it('restoring a history item switches inspector back to Decoded Result tab', () => {
    localStorage.setItem(
      'genqr_scan_history_v1',
      JSON.stringify([
        { id: '1', raw: 'https://restored.example/item', type: 'url', title: 'restored.example', timestamp: 1700000004000 }
      ])
    );

    render(<QRScannerApp locale="en" />);
    const historyTab = screen.getByRole('tab', { name: /History/i });
    fireEvent.click(historyTab);
    expect(historyTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByTitle('Click to view decoded result'));
    const resultTab = screen.getByRole('tab', { name: /Decoded Result/i });
    expect(resultTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Open Website Link')).toBeInTheDocument();
  });
});
