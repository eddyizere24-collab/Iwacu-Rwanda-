/**
 * What may be kept from a question a visitor agreed to share. Private details are masked;
 * questions about sensitive personal matters, or that give a name, are not kept at all.
 * This is a word-based filter, so the owner still reviews every entry.
 */

const SELF_IDENTIFYING = /\b(nitwa|amazina yanjye|izina ryanjye|my name is|i am called|je m'appelle|mon nom est|jina langu)\b/i;

const SENSITIVE = new RegExp(
  "\\b(" + [
    // Kinyarwanda (stems may continue)
    "ku ngufu", "ihohoter\\w*", "\\w*hohotewe", "\\w*kubiswe", "\\w*kubise", "kwiyahura", "\\w*iyahur\\w*", "sida",
    "virusi itera", "\\w*rwaye", "uburwayi", "indwara", "\\w*twite", "gutwita", "inda", "imiti", "\\w*funzwe", "gufungwa",
    "umwenda", "amadeni", "ideni", "ubwoko", "idini",
    // English
    "rape\\w*", "abuse\\w*", "suicide", "kill myself", "hiv", "aids", "pregnan\\w*", "sick", "disease", "medicine",
    "arrested", "prison", "debt",
    // French
    "viol\\w*", "maladie", "malade", "enceinte", "médicament\\w*", "arrêté", "dette\\w*",
  ].join("|") + ")(?![\\p{L}])",
  "iu",
);

const NUMBER_WORD = "(?:zeru|rimwe|kabiri|gatatu|kane|gatanu|gatandatu|karindwi|umunani|icyenda|zero|one|two|three|four|five|six|seven|eight|nine|un|deux|trois|quatre|cinq|sept|huit|neuf)";
const SPOKEN_NUMBER_RUN = new RegExp(`\\b${NUMBER_WORD}(?:[\\s,-]+${NUMBER_WORD}){4,}\\b`, "i");

export function prepareContribution(input: string): string | null {
  const text = input.normalize("NFC").replace(/\s+/g, " ").trim();
  if (text.length < 8 || text.length > 300) return null;
  if (SELF_IDENTIFYING.test(text) || SENSITIVE.test(text) || SPOKEN_NUMBER_RUN.test(text)) return null;
  const masked = text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[imeyili]")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, "[aderesi]")
    .replace(/-?\d{1,3}\.\d{3,}/g, "[ahantu]")
    .replace(/\+?\d(?:[\s.()\/-]*\d){4,}/g, "[nimero]");
  if (/@/.test(masked)) return null;
  const words = masked.split(" ").filter((word) => /\p{L}/u.test(word) && !word.startsWith("["));
  return words.length >= 3 ? masked : null;
}
