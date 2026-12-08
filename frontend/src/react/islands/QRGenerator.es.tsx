import dict from '@/i18n/locales/es.json';
import { pickStudioDict } from '@/i18n/clientSlices';
import QRGeneratorApp from '@/react/QRGeneratorApp';

export default function QRGeneratorEs() {
  return <QRGeneratorApp locale="es" initialDict={pickStudioDict(dict)} />;
}

