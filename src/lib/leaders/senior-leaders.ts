/**
 * The President and the head of each province (or the City of Kigali), shown above the local leaders.
 * Names were checked on 2026-12-02 against official Government websites (see sourceUrl).
 * Leaders change: update the name here and the date in VERIFIED_ON, nothing else.
 * `photo` is a file in /public that the owner supplied himself; null shows initials. Never link photos from other sites.
 */
export type SeniorLeaderCard = {
  id: string;
  name: string;
  title: { rw: string; en: string; fr: string };
  unit: { rw: string; en: string; fr: string };
  /** "country" or "province", used only for the small label above the name. */
  level: "country" | "province";
  photo: string | null;
  /** Small 128px copy for the list row; falls back to `photo`. */
  thumb?: string | null;
  sourceUrl: string;
  /** Date this card was last checked against the official site, when different from VERIFIED_ON. */
  verifiedOn?: string;
  /** People shown right under this leader (for example the City of Kigali's vice mayors). */
  deputies?: SeniorLeaderCard[];
};

export const VERIFIED_ON = "2026-12-02";

export const NATIONAL_LEADER: SeniorLeaderCard = {
  id: "rwanda-president",
  name: "Paul KAGAME",
  title: { rw: "Perezida wa Repubulika", en: "President of the Republic", fr: "Président de la République" },
  unit: { rw: "u Rwanda", en: "Rwanda", fr: "Rwanda" },
  level: "country",
  photo: "/leaders/rwanda-president.jpg",
  thumb: "/leaders/rwanda-president-thumb.jpg",
  sourceUrl: "https://www.gov.rw/president",
  verifiedOn: "2026-12-03",
};

export const REGIONAL_LEADERS: Readonly<Record<string, SeniorLeaderCard>> = {
  "RW-P1": {
    id: "kigali-mayor",
    name: "Dusengiyumva Samuel",
    title: { rw: "Meya w'Umujyi wa Kigali", en: "Mayor of the City of Kigali", fr: "Maire de la Ville de Kigali" },
    unit: { rw: "Umujyi wa Kigali", en: "City of Kigali", fr: "Ville de Kigali" },
    level: "province",
    photo: "/leaders/kigali-mayor.jpg",
    thumb: "/leaders/kigali-mayor-thumb.jpg",
    sourceUrl: "https://www.kigalicity.gov.rw",
    verifiedOn: "2026-12-03",
    deputies: [
      {
        id: "kigali-vice-mayor-urbanization",
        name: "Dusabimana Fulgence",
        title: {
          rw: "Umuyobozi Wungirije w'Umujyi ushinzwe Imiturire n'Ibikorwa Remezo",
          en: "Vice Mayor in Charge of Urbanization and Infrastructure",
          fr: "Maire adjoint chargé de l'urbanisation et des infrastructures",
        },
        unit: { rw: "Umujyi wa Kigali", en: "City of Kigali", fr: "Ville de Kigali" },
        level: "province",
        photo: "/leaders/kigali-vice-mayor-urbanization.jpg",
        thumb: "/leaders/kigali-vice-mayor-urbanization-thumb.jpg",
        sourceUrl: "https://www.kigalicity.gov.rw",
        verifiedOn: "2026-12-03",
      },
      {
        id: "kigali-vice-mayor-socio-economic",
        name: "Urujeni Martine",
        title: {
          rw: "Umuyobozi Wungirije w'Umujyi ushinzwe Ubukungu n'Imibereho Myiza y'Abaturage",
          en: "Vice Mayor in Charge of Socio-Economic Affairs",
          fr: "Maire adjointe chargée des affaires socio-économiques",
        },
        unit: { rw: "Umujyi wa Kigali", en: "City of Kigali", fr: "Ville de Kigali" },
        level: "province",
        photo: "/leaders/kigali-vice-mayor-socio-economic.jpg",
        thumb: "/leaders/kigali-vice-mayor-socio-economic-thumb.jpg",
        sourceUrl: "https://www.kigalicity.gov.rw",
        verifiedOn: "2026-12-03",
      },
      {
        id: "kigali-city-manager",
        name: "Kabahire Stella",
        title: { rw: "Umuyobozi Nshingwabikorwa w'Umujyi (City Manager)", en: "City Manager", fr: "City Manager de la Ville" },
        unit: { rw: "Umujyi wa Kigali", en: "City of Kigali", fr: "Ville de Kigali" },
        level: "province",
        photo: "/leaders/kigali-city-manager.jpg",
        thumb: "/leaders/kigali-city-manager-thumb.jpg",
        sourceUrl: "https://www.kigalicity.gov.rw",
        verifiedOn: "2026-12-03",
      },
    ],
  },
  "RW-P2": {
    id: "southern-governor",
    name: "Alice KAYITESI",
    title: { rw: "Guverineri w'Intara y'Amajyepfo", en: "Governor of the Southern Province", fr: "Gouverneure de la Province du Sud" },
    unit: { rw: "Intara y'Amajyepfo", en: "Southern Province", fr: "Province du Sud" },
    level: "province",
    photo: null,
    sourceUrl: "https://www.southernprovince.gov.rw/en/1/province/about-the-province",
  },
  "RW-P3": {
    id: "western-governor",
    name: "NTIBITURA Jean Bosco",
    title: { rw: "Guverineri w'Intara y'Iburengerazuba", en: "Governor of the Western Province", fr: "Gouverneur de la Province de l'Ouest" },
    unit: { rw: "Intara y'Iburengerazuba", en: "Western Province", fr: "Province de l'Ouest" },
    level: "province",
    photo: null,
    sourceUrl: "https://www.minaloc.gov.rw/news-detail/handover-ceremony-between-outgoing-governor-dushimimana-and-new-governor-ntibitura",
  },
  "RW-P4": {
    id: "northern-governor",
    name: "MUGABOWAGAHUNDE Maurice",
    title: { rw: "Guverineri w'Intara y'Amajyaruguru", en: "Governor of the Northern Province", fr: "Gouverneur de la Province du Nord" },
    unit: { rw: "Intara y'Amajyaruguru", en: "Northern Province", fr: "Province du Nord" },
    level: "province",
    photo: null,
    sourceUrl: "https://www.northernprovince.gov.rw/en/province/translate-to-english-ubuyobozi-bwintara",
  },
  "RW-P5": {
    id: "eastern-governor",
    name: "Pudence RUBINGISA",
    title: { rw: "Guverineri w'Intara y'Iburasirazuba", en: "Governor of the Eastern Province", fr: "Gouverneur de la Province de l'Est" },
    unit: { rw: "Intara y'Iburasirazuba", en: "Eastern Province", fr: "Province de l'Est" },
    level: "province",
    photo: null,
    sourceUrl: "https://easternprovince.gov.rw/en/province/about",
  },
};

export function allSeniorLeaders(): SeniorLeaderCard[] {
  return [NATIONAL_LEADER, ...Object.values(REGIONAL_LEADERS).flatMap((leader) => [leader, ...(leader.deputies ?? [])])];
}

export function seniorLeaderById(id: string): SeniorLeaderCard | null {
  return allSeniorLeaders().find((leader) => leader.id === id) ?? null;
}

/** Public contact verified on the leader's own official website (only what is confirmed is listed). */
export const VERIFIED_CONTACTS: Readonly<Record<string, Array<{ type: "office_phone" | "email" | "website"; label: string; value: string }>>> = {
  "eastern-governor": [
    { type: "office_phone", label: "Hamagara 3532", value: "3532" },
    { type: "email", label: "Email", value: "info@easternprovince.gov.rw" },
  ],
};

/** "RW-P2-D21-S2101" -> the Southern Province card. Country-level or unknown codes give null. */
export function regionalLeaderForScope(scopeCode: string | null | undefined): SeniorLeaderCard | null {
  if (!scopeCode) return null;
  const [country, province] = scopeCode.split("-");
  if (country !== "RW" || !province) return null;
  return REGIONAL_LEADERS[country + "-" + province] ?? null;
}
