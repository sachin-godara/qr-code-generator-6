import dict from '@/i18n/locales/es.json';
import { pickStudioDict } from '@/i18n/clientSlices';
import QRGeneratorApp from '@/react/QRGeneratorApp';

export default function QRGeneratorEs({ pathname, initialTool }: { pathname?: string; initialTool?: string }) {
  return <QRGeneratorApp locale="es" initialDict={pickStudioDict(dict)} pathname={pathname} initialTool={initialTool} />;
}

