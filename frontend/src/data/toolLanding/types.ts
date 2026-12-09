import type { Locale } from '../../i18n/config';
import type { AstroIconName } from '../../lib/astroIcons';

export type ToolLandingId = 'url' | 'wifi' | 'vcard' | 'email' | 'event' | 'logo' | 'free';

export interface ToolSpecRow {
  field: string;
  value: string;
  notes: string;
}

export interface ToolSpecSection {
  title: string;
  summary: string;
  syntaxLabel?: string;
  syntaxExample?: string;
  columns: {
    field: string;
    value: string;
    notes: string;
  };
  rows: ToolSpecRow[];
}

export interface ToolLandingLocaleData {
  title: string;
  h1?: string;
  desc: string;
  keywords: string;
  badge: string;
  stepsTitle: string;
  steps: Array<{ title: string; desc: string }>;
  specSection: ToolSpecSection;
  tipsTitle: string;
  tips: Array<{ icon: AstroIconName; title: string; desc: string }>;
  guide?: {
    badge: string;
    title: string;
    desc: string;
    btn: string;
    path: string;
  };
  faqsTitle: string;
  faqs: Array<{ q: string; a: string }>;
  otherToolsTitle: string;
  ctaTitle: string;
  ctaDesc: string;
  ctaBtn: string;
}

export interface ToolLandingConfig {
  id: ToolLandingId;
  canonicalSlug: string;
  footerKey: string;
  locales: Record<Locale, ToolLandingLocaleData>;
}

