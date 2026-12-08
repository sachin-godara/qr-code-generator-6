import dict from '@/i18n/locales/en.json';
import { pickScannerDict } from '@/i18n/clientSlices';
import QRScannerApp from '@/react/scanner/QRScannerApp';

export default function QRScannerEn() {
  return <QRScannerApp locale="en" initialDict={pickScannerDict(dict)} />;
}
