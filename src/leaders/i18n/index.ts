/**
 * src/leaders/i18n/index.ts
 * Section 10: default language Kinyarwanda (rw), second English (en),
 * structure ready for French (fr) — fr falls back to en for now.
 * No hard-coded strings live in components: they always go through
 * `getDictionary(lang)` and, for text with a placeholder, `t()`.
 */
import { rw, type Dictionary } from "./rw";
import { en } from "./en";

export type Lang = "rw" | "en" | "fr";

export function getDictionary(lang: Lang): Dictionary {
  if (lang === "rw") return rw;
  // 'fr' falls back to 'en' until French copy exists (out of scope, section 15).
  return en;
}

/**
 * Replaces {placeholder} tokens in a dictionary string.
 * t("Muraho, {officeName}", { officeName: "Umurenge wa Nyarugunga" })
 */
export function t(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function isValidLang(value: string | null | undefined): value is Lang {
  return value === "rw" || value === "en" || value === "fr";
}

export const DEFAULT_LANG: Lang = "rw";
export { type Dictionary };
