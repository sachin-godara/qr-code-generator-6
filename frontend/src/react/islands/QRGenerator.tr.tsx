import dict from '@/i18n/locales/tr.json';
import { pickStudioDict } from '@/i18n/clientSlices';
import QRGeneratorApp from '@/react/QRGeneratorApp';

export default function QRGeneratorTr({ pathname }: { pathname?: string }) {
  return <QRGeneratorApp locale="tr" initialDict={pickStudioDict(dict)} pathname={pathname} />;
}

