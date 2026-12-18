"use client";

import * as React from "react";
import { TRANSLATIONS, type Language } from "@/constants/translations";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (typeof TRANSLATIONS)["en"] | (typeof TRANSLATIONS)["bn"];
}

const LanguageContext = React.createContext<LanguageContextValue | null>(null);
const LANG_EVENT = "krishihaat-lang-change";

function subscribeLanguage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

function getLanguageSnapshot(): Language {
  const saved = window.localStorage.getItem("krishihaat-lang");
  return saved === "bn" ? "bn" : "en";
}

function getServerLanguageSnapshot(): Language {
  return "en";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = React.useSyncExternalStore(
    subscribeLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );

  const setLang = React.useCallback((next: Language) => {
    window.localStorage.setItem("krishihaat-lang", next);
    window.dispatchEvent(new Event(LANG_EVENT));
  }, []);

  const toggleLang = React.useCallback(() => {
    setLang(lang === "en" ? "bn" : "en");
  }, [lang, setLang]);

  const value = React.useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: TRANSLATIONS[lang],
    }),
    [lang, setLang, toggleLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = React.useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
