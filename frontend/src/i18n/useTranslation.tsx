import React, { createContext, useContext } from 'react';
import { defaultLocale, isValidLocale, type Locale } from './config';
import { translateFromDict } from './translateCore';
import type { ClientDictionary } from './clientSlices';

function getTestDictionaries(): Record<string, ClientDictionary> | undefined {
  return (globalThis as any).__TEST_I18N_DICTS__;
}

function resolveDict(locale: Locale, initialDict?: ClientDictionary): ClientDictionary {
  if (initialDict) return initialDict;
  const testDicts = getTestDictionaries();
  if (testDicts) {
    return testDicts[locale] || testDicts[defaultLocale] || {};
  }
  return {};
}

interface TranslationContextValue {
  locale: Locale;
  t: (key: string, params?: Record<string, string | number>, fallback?: string) => string;
  dict: ClientDictionary;
}

const TranslationContext = createContext<TranslationContextValue>({
  locale: defaultLocale,
  t: (key, params, fallback) => {
    const testDicts = getTestDictionaries();
    const dict = testDicts?.[defaultLocale];
    return translateFromDict(dict, key, params, fallback);
  },
  dict: {},
});

export interface TranslationProviderProps {
  locale?: string;
  initialDict?: ClientDictionary;
  children: React.ReactNode;
}

export const TranslationProvider: React.FC<TranslationProviderProps> = ({
  locale,
  initialDict,
  children,
}) => {
  const currentLocale: Locale = locale && isValidLocale(locale) ? locale : defaultLocale;
  const activeDict = resolveDict(currentLocale, initialDict);
  const testDicts = getTestDictionaries();
  const fallbackDict =
    !initialDict && currentLocale !== defaultLocale && testDicts
      ? testDicts[defaultLocale]
      : undefined;

  const translate = (key: string, params?: Record<string, string | number>, fallback?: string) => {
    return translateFromDict(activeDict, key, params, fallback, fallbackDict);
  };

  return (
    <TranslationContext.Provider
      value={{
        locale: currentLocale,
        t: translate,
        dict: activeDict,
      }}
    >
      {children}
    </TranslationContext.Provider>
  );
};

export function useTranslation() {
  return useContext(TranslationContext);
}
