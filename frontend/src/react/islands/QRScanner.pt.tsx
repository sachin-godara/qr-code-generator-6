import dict from '@/i18n/locales/pt.json';
import { pickScannerDict } from '@/i18n/clientSlices';
import QRScannerApp from '@/react/scanner/QRScannerApp';

export default function QRScannerPt() {
  return <QRScannerApp locale="pt" initialDict={pickScannerDict(dict)} />;
}
