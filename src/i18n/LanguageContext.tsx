import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { SupportedLanguage, SUPPORTED_LANGUAGES } from "./types";

interface LanguageContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "vi",
  setLang: () => {},
});

const STORAGE_KEY = "gear_tester_lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<SupportedLanguage>("vi");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as SupportedLanguage | null;
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        setLangState(saved);
        document.documentElement.lang = saved;
        return;
      }
      const nav = (navigator.language || "").toLowerCase();
      if (nav.startsWith("en")) setLangState("en");
      else if (nav.startsWith("ko")) setLangState("ko");
      else if (nav.startsWith("ja")) setLangState("ja");
      else if (nav.startsWith("zh")) setLangState("zh");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = (next: SupportedLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
