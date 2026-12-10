import dict from '@/i18n/locales/en.json';
import { pickStudioDict } from '@/i18n/clientSlices';
import QRGeneratorApp from '@/react/QRGeneratorApp';

export default function QRGeneratorEn({ pathname }: { pathname?: string }) {
  return <QRGeneratorApp locale="en" initialDict={pickStudioDict(dict)} pathname={pathname} />;
}

