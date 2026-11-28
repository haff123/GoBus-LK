import { useCallback, useState } from 'react';
import { LanguageContext } from './languageContextValue';
import { SUPPORTED_LANGUAGES, translateKey } from '../i18n/translations';

const LANG_STORAGE_KEY = 'gobus-lk-lang-v1';

function loadInitialLang() {
  try {
    const saved = globalThis.localStorage?.getItem(LANG_STORAGE_KEY);
    if (SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => loadInitialLang());

  const setLanguage = useCallback((nextLang) => {
    if (!SUPPORTED_LANGUAGES.some((l) => l.code === nextLang)) return;
    setLanguageState(nextLang);
    try {
      globalThis.localStorage?.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const t = useCallback((key) => translateKey(language, key), [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

