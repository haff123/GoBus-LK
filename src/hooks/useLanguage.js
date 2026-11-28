import { useContext } from 'react';
import { LanguageContext } from '../context/languageContextValue';
import { translateKey } from '../i18n/translations';

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: 'en',
      setLanguage: () => {},
      t: (key) => translateKey('en', key),
    };
  }
  return ctx;
}

