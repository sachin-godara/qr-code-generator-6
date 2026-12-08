import dict from '@/i18n/locales/tr.json';
import { pickScannerDict } from '@/i18n/clientSlices';
import QRScannerApp from '@/react/scanner/QRScannerApp';

export default function QRScannerTr() {
  return <QRScannerApp locale="tr" initialDict={pickScannerDict(dict)} />;
}
