import dict from '@/i18n/locales/de.json';
import { pickStudioDict } from '@/i18n/clientSlices';
import QRGeneratorApp from '@/react/QRGeneratorApp';

export default function QRGeneratorDe({ pathname }: { pathname?: string }) {
  return <QRGeneratorApp locale="de" initialDict={pickStudioDict(dict)} pathname={pathname} />;
}

