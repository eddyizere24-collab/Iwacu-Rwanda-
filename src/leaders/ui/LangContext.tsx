"use client";

/**
 * src/leaders/ui/LangContext.tsx
 * Section 10: "Language switch in the menu, remembered in a cookie
 * (and a ?lang= override)." No hard-coded strings in components —
 * every piece of UI text comes from here.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getDictionary, isValidLang, DEFAULT_LANG, type Lang, type Dictionary } from "../i18n/index";

interface LangContextValue {
  lang: Lang;
  dict: Dictionary;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangContextValue | null>(null);

function readCookieLang(): Lang | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)iwacu_lang=([^;]+)/);
  const value = match?.[1] ? decodeURIComponent(match[1]) : null;
  return isValidLang(value) ? value : null;
}

function readQueryLang(): Lang | null {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("lang");
  return isValidLang(value) ? value : null;
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  useEffect(() => {
    const initial = readQueryLang() ?? readCookieLang() ?? DEFAULT_LANG;
    setLangState(initial);
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    if (typeof document !== "undefined") {
      document.cookie = `iwacu_lang=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }
  };

  const value = useMemo<LangContextValue>(() => ({ lang, dict: getDictionary(lang), setLang }), [lang]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used within a LangProvider");
  return ctx;
}
