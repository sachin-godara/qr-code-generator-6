import dict from '@/i18n/locales/es.json';
import { pickScannerDict } from '@/i18n/clientSlices';
import QRScannerApp from '@/react/scanner/QRScannerApp';

export default function QRScannerEs() {
  return <QRScannerApp locale="es" initialDict={pickScannerDict(dict)} />;
}
