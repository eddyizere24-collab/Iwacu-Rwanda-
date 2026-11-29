// Turns digits into Kinyarwanda words just before speech. The text on screen keeps its digits.

type NounClass = "count" | "ba" | "mi" | "ma" | "bi" | "n" | "tu";

// Final digit forms 1..9, agreeing with the noun that is counted.
const UNITS: Record<NounClass, readonly string[]> = {
  count: ["rimwe", "kabiri", "gatatu", "kane", "gatanu", "gatandatu", "karindwi", "umunani", "icyenda"],
  ba: ["umwe", "babiri", "batatu", "bane", "batanu", "batandatu", "barindwi", "umunani", "icyenda"],
  mi: ["umwe", "ibiri", "itatu", "ine", "itanu", "itandatu", "irindwi", "umunani", "icyenda"],
  ma: ["rimwe", "abiri", "atatu", "ane", "atanu", "atandatu", "arindwi", "umunani", "icyenda"],
  bi: ["kimwe", "bibiri", "bitatu", "bine", "bitanu", "bitandatu", "birindwi", "umunani", "icyenda"],
  n: ["imwe", "ebyiri", "eshatu", "enye", "eshanu", "esheshatu", "ndwi", "umunani", "icyenda"],
  tu: ["kamwe", "tubiri", "dutatu", "tune", "dutanu", "dutandatu", "turindwi", "umunani", "icyenda"],
};

// Plural nouns this site commonly counts. Other nouns keep the plain counting form.
const NOUNS: Record<string, NounClass> = {
  abantu: "ba", abayobozi: "ba", abaturage: "ba", abanyarwanda: "ba", abakozi: "ba", abanyeshuri: "ba",
  imirenge: "mi", imidugudu: "mi", imyaka: "mi", iminsi: "mi", imiryango: "mi", iminota: "mi",
  amashuri: "ma", amavuriro: "ma", amasaha: "ma", amezi: "ma", amafaranga: "ma",
  ibigo: "bi", ibitaro: "bi", ibyumweru: "bi", ibirometero: "bi",
  intara: "n", inshuro: "n",
  uturere: "tu", utugari: "tu",
  // The same nouns after "mu", "ku", "aba..." drop their first vowel.
  bantu: "ba", bayobozi: "ba", baturage: "ba", mirenge: "mi", midugudu: "mi", myaka: "mi", minsi: "mi",
  turere: "tu", tugari: "tu",
};

const ORDINALS = ["", "mbere", "kabiri", "gatatu", "kane", "gatanu", "gatandatu", "karindwi", "munani",
  "cyenda", "cumi"];
const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };

const TENS = ["", "icumi", "makumyabiri", "mirongo itatu", "mirongo ine", "mirongo itanu",
  "mirongo itandatu", "mirongo irindwi", "mirongo inani", "mirongo cyenda"];
const HUNDREDS = ["", "ijana", "magana abiri", "magana atatu", "magana ane", "magana atanu",
  "magana atandatu", "magana arindwi", "magana inani", "magana cyenda"];
const HOURS = ["", "moya", "mbiri", "tatu", "yine", "tanu", "sita", "saba", "munani", "cyenda", "kumi",
  "kumi n'imwe", "kumi n'ebyiri"];
const MONTHS = ["", "Mutarama", "Gashyantare", "Werurwe", "Mata", "Gicurasi", "Kamena", "Nyakanga",
  "Kanama", "Nzeri", "Ukwakira", "Ugushyingo", "Ukuboza"];

function join(left: string, right: string): string {
  if (!left) return right;
  if (!right) return left;
  return /^[aeiou]/i.test(right) ? `${left} n'${right}` : `${left} na ${right}`;
}

function belowThousand(n: number, cls: NounClass): string {
  const ten = Math.floor((n % 100) / 10);
  const unit = n % 10;
  const unitWord = unit ? UNITS[cls][unit - 1] : "";
  const tail = ten === 0 ? unitWord : ten === 1 && unit ? join("cumi", unitWord) : join(TENS[ten], unitWord);
  return join(HUNDREDS[Math.floor(n / 100)], tail);
}

export function numberToWords(value: number, cls: NounClass = "count"): string {
  if (value === 0) return "zeru";
  const billions = Math.floor(value / 1e9);
  const millions = Math.floor((value % 1e9) / 1e6);
  const thousands = Math.floor((value % 1e6) / 1000);
  const rest = value % 1000;
  const parts: string[] = [];
  if (billions) parts.push(`miliyari ${belowThousand(billions, "n")}`);
  if (millions) parts.push(`miliyoni ${belowThousand(millions, "n")}`);
  if (thousands) parts.push(thousands === 1 ? "igihumbi" : `ibihumbi ${belowThousand(thousands, "bi")}`);
  if (rest) parts.push(belowThousand(rest, cls));
  return parts.reduce(join, "");
}

const digitWords = (value: string) =>
  value.replace(/\D/g, "").split("").map((d) => (d === "0" ? "zeru" : UNITS.count[Number(d) - 1])).join(" ");

// "1,250" and "1.250" are thousands; "2.5" and "2,5" are decimals.
const NUMBER = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?`;

function amountToWords(raw: string, cls: NounClass = "count"): string {
  const grouped = /^\d{1,3}(?:[.,]\d{3})+/.test(raw);
  const [whole, fraction] = grouped
    ? [raw.replace(/,/g, "").replace(/\.(?=\d{3}(?:\.|$))/g, ""), undefined]
    : raw.split(/[.,]/);
  const [integer, decimals] = whole.includes(".") ? whole.split(".") : [whole, fraction];
  // Very long digit strings and leading zeros are codes, not quantities.
  if (integer.length > 12 || (integer.length > 1 && integer.startsWith("0"))) return digitWords(raw);
  const words = numberToWords(Number(integer), cls);
  if (!decimals || /^0+$/.test(decimals)) return words;
  const part = decimals.length <= 2 && !decimals.startsWith("0")
    ? numberToWords(Number(decimals), "bi")
    : digitWords(decimals);
  return `${words} n'ibice ${part}`;
}

function clockWords(hour: number, minute: number): string {
  const period = hour >= 5 && hour <= 11 ? "za mu gitondo"
    : hour >= 12 && hour <= 15 ? "z'amanywa"
      : hour >= 16 && hour <= 18 ? "z'umugoroba" : "z'ijoro";
  const spokenHour = HOURS[((hour + 5) % 12) + 1];
  const minutes = minute === 0 ? ""
    : minute === 30 ? " n'igice"
      : ` n'iminota ${numberToWords(minute, "mi")}`;
  return `saa ${spokenHour}${minutes} ${period}`;
}

// Boundaries that leave codes such as "RN1", "COVID-19" or "A4" alone.
const START = String.raw`(?<![\p{L}\p{N}]|\p{L}-)`;
const END = String.raw`(?![\p{L}\p{N}])`;
const re = (body: string) => new RegExp(START + body + END, "giu");

function convert(text: string): string {
  const time = String.raw`([01]?\d|2[0-3])[:h]([0-5]\d)`;
  return text
    // Phone numbers, then digits already spaced out one by one: read each digit.
    .replace(/(?<![\p{L}\p{N}])(?:\+\s*)?(?:250[\s.-]*)?\(?0?\)?[\s.-]*7[2389](?:[\s.-]*\d){7}(?!\d)/gu, digitWords)
    .replace(/(?<![\p{L}\p{N}])(?:\+\s*250|0)[\s.-]*2(?:[\s.-]*\d){7,8}(?!\d)/gu, digitWords)
    .replace(re(String.raw`\d(?: \d){2,}`), digitWords)
    // Short codes announced as numbers to call.
    .replace(/\b(nimero(?: ya telefoni)?|hamagara|telefoni)(\s*:?\s+)(\d{3,4})(?![\p{L}\p{N}]|[.,]\d)/giu,
      (_, word: string, gap: string, code: string) => `${word}${gap}${digitWords(code)}`)
    // Dates.
    .replace(re(String.raw`(\d{1,2})/(\d{1,2})/(\d{4})`), (all, d: string, m: string, y: string) =>
      MONTHS[Number(m)]
        ? `${Number(d) === 1 ? "mbere" : numberToWords(Number(d))} ${MONTHS[Number(m)]} ${numberToWords(Number(y))}`
        : all)
    // "ku wa 1 Nyakanga" is the first of July, not "one July".
    .replace(new RegExp(String.raw`\b(wa|itariki ya|tariki ya)(\s+)0?1(?=\s+(?:${MONTHS.slice(1).join("|")})\b)`, "giu"),
      "$1$2mbere")
    // Clock times, including ranges.
    .replace(new RegExp(String.raw`(?:\bsaa\s+)?` + START + time + String.raw`\s*[-–]\s*` + time + END, "giu"),
      (_, h1: string, m1: string, h2: string, m2: string) =>
        `${clockWords(Number(h1), Number(m1))} kugeza ${clockWords(Number(h2), Number(m2))}`)
    .replace(new RegExp(String.raw`(?:\bsaa\s+)?` + START + time + END, "giu"),
      (_, h: string, m: string) => clockWords(Number(h), Number(m)))
    .replace(/\bsaa\s+(1[0-2]|[1-9])(?![\p{L}\p{N}]|[.,:]\d)/giu, (_, h: string) => `saa ${HOURS[Number(h)]}`)
    // Percentages, money and units.
    .replace(re(`(${NUMBER})\\s*%`), (_, n: string) => `${amountToWords(n)} ku ijana`)
    .replace(new RegExp(String.raw`(\bamafaranga\s+)?` + START + `(${NUMBER})\\s*(?:RWF|FRW)` + END, "giu"),
      (_, lead: string | undefined, n: string) => `${lead ?? "amafaranga "}${amountToWords(n, "ma")}`)
    .replace(new RegExp(String.raw`(\bamafaranga\s+)?\b(?:RWF|FRW)\s*` + `(${NUMBER})` + END, "giu"),
      (_, lead: string | undefined, n: string) => `${lead ?? "amafaranga "}${amountToWords(n, "ma")}`)
    .replace(re(`(${NUMBER})\\s*km`), (_, n: string) => `ibirometero ${amountToWords(n, "bi")}`)
    .replace(re(`(${NUMBER})\\s*kg`), (_, n: string) => `ibiro ${amountToWords(n, "bi")}`)
    .replace(re(`(${NUMBER})\\s*m`), (_, n: string) => `metero ${amountToWords(n, "n")}`)
    // Counted nouns, then every other number.
    .replace(new RegExp(String.raw`\b(${Object.keys(NOUNS).join("|")})(\s*:\s*|\s+)(${NUMBER})` + END, "giu"),
      (_, noun: string, gap: string, n: string) => `${noun}${gap}${amountToWords(n, NOUNS[noun.toLowerCase()])}`)
    .replace(re(`(${NUMBER})`), (_, n: string) => amountToWords(n));
}

// Place names such as "Nyakabanda II" or "Karambo Ya 1" are ordinals, not letters or counts.
function placeOrdinals(text: string): string {
  return text
    .replace(/(?<![\p{L}\p{N}])(\p{Lu}[\p{Ll}\p{M}]{2,}) +(VIII|VII|VI|IV|IX|III|II|I|V|X)(?![\p{L}\p{N}'’-])/gu,
      (_, name: string, roman: string) => `${name} ya ${ORDINALS[ROMAN[roman]]}`)
    .replace(/(?<![\p{L}\p{N}])(\p{Lu}[\p{Ll}\p{M}]{2,}) [Yy]a ([1-9]|10)(?=\s*(?:$|[,;:!?)\n]|\.(?!\d)))/gu,
      (all, name: string, n: string) => (NOUNS[name.toLowerCase()] ? all : `${name} ya ${ORDINALS[Number(n)]}`));
}

// What the eye reads as a break must be heard as one: the voice only pauses at punctuation.
function addPauses(text: string): string {
  return text
    .split(/\r?\n+/)
    .map((line) => line.replace(/^\s*[-*•▪◦]\s+/u, "").trim())
    .filter(Boolean)
    .map((line, index, lines) => (index < lines.length - 1 && !/[.!?:;,]$/.test(line) ? `${line}.` : line))
    .join(" ")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s*[·•›|→]\s*/gu, ", ")
    .replace(/\s+[—–]\s+/gu, ", ")
    .replace(/([.!?])\.+/g, "$1");
}

export function toSpokenKinyarwanda(text: string): string {
  // Web and e-mail addresses are left exactly as written.
  const parts = text.split(/((?:https?:\/\/|www\.)\S+|\S+@\S+)/g);
  // All-capital brand words are otherwise spelled out letter by letter.
  const plain = (part: string) => placeOrdinals(part.replace(/\bIWACU\b/g, "Iwacu").replace(/\bRWANDA\b/g, "Rwanda"));
  const spoken = parts
    .map((part, index) => (index % 2 ? part : /\d/.test(part) ? convert(plain(part)) : plain(part)))
    .join("");
  return addPauses(spoken);
}

const LINKS: Record<string, [string, "wa" | "ka"]> = {
  village: ["Umudugudu", "wa"], cell: ["Akagari", "ka"], sector: ["Umurenge", "wa"], district: ["Akarere", "ka"],
};

/** "Akarere ka Gasabo", "Akagari k'Akabahizi": how a Rwandan names a place aloud. */
export function rwPlacePhrase(level: string, name: string): string {
  if (level === "province") return /^(Intara|Umujyi)\b/i.test(name) ? name : `Intara ya ${name}`;
  const link = LINKS[level];
  if (!link) return name;
  const [title, particle] = link;
  return /^[aeiou]/i.test(name) ? `${title} ${particle[0]}'${name}` : `${title} ${particle} ${name}`;
}
