import dict from '@/i18n/locales/pt.json';
import { pickStudioDict } from '@/i18n/clientSlices';
import QRGeneratorApp from '@/react/QRGeneratorApp';

export default function QRGeneratorPt({ pathname, initialTool }: { pathname?: string; initialTool?: string }) {
  return <QRGeneratorApp locale="pt" initialDict={pickStudioDict(dict)} pathname={pathname} initialTool={initialTool} />;
}

