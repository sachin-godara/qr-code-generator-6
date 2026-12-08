import dict from '@/i18n/locales/de.json';
import { pickScannerDict } from '@/i18n/clientSlices';
import QRScannerApp from '@/react/scanner/QRScannerApp';

export default function QRScannerDe() {
  return <QRScannerApp locale="de" initialDict={pickScannerDict(dict)} />;
}

