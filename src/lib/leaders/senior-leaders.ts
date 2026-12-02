export type SeniorLeaderContact = {
  kind: "phone" | "email" | "website" | "social";
  label: string;
  value: string;
};

export type SeniorLeaderCard = {
  id: string;
  name: string;
  title: { rw: string; en: string; fr: string };
  unit: { rw: string; en: string; fr: string };
  photoUrl: string;
  sourceUrl: string;
  contacts: SeniorLeaderContact[];
  note?: { rw: string; en: string; fr: string };
};

export const NATIONAL_LEADER: SeniorLeaderCard = {
  id: "rwanda-president",
  name: "Paul KAGAME",
  title: {
    rw: "Perezida wa Repubulika",
    en: "President of the Republic",
    fr: "Président de la République",
  },
  unit: {
    rw: "Igihugu · u Rwanda",
    en: "Country · Rwanda",
    fr: "Pays · Rwanda",
  },
  photoUrl: "https://www.gov.rw/fileadmin/user_upload/gov_user_upload/PaulKagame_Web.jpeg",
  sourceUrl: "https://www.gov.rw/president",
  contacts: [
    {
      kind: "email",
      label: "Imeri rusange ya Guverinoma (ntabwo ari iyihariye ya Perezidansi)",
      value: "info@gov.rw",
    },
    { kind: "website", label: "Urubuga rwa Perezida", value: "https://www.gov.rw/president" },
    { kind: "social", label: "Ibiro bya Perezida kuri X · @UrugwiroVillage", value: "https://x.com/UrugwiroVillage" },
    { kind: "social", label: "Paul Kagame kuri X · @PaulKagame", value: "https://x.com/PaulKagame" },
    { kind: "social", label: "Facebook · PresidentPaulKagame", value: "https://facebook.com/PresidentPaulKagame" },
    { kind: "social", label: "Instagram · Paul Kagame", value: "https://www.instagram.com/paulkagame/" },
  ],
  note: {
    rw: "Icyicaro: Village Urugwiro, Kigali, Rwanda. Urubuga rwa Leta ntirwerekana nimero rusange y'ibiro bya Perezidansi. Nta nimero yatekerejweho cyangwa yakuwe ku rutonde rutizewe yashyizwemo.",
    en: "Office: Village Urugwiro, Kigali, Rwanda. The Government website does not publish a general Office of the President phone number. No unverified number has been added.",
    fr: "Siège : Village Urugwiro, Kigali, Rwanda. Le site du Gouvernement ne publie pas de numéro général du Bureau du Président. Aucun numéro non vérifié n'a été ajouté.",
  },
};

export const REGIONAL_LEADERS: Readonly<Record<string, SeniorLeaderCard>> = {
  "RW-P1": {
    id: "kigali-mayor",
    name: "Dusengiyumva Samuel",
    title: {
      rw: "Meya w'Umujyi wa Kigali",
      en: "Mayor of the City of Kigali",
      fr: "Maire de la Ville de Kigali",
    },
    unit: {
      rw: "Umujyi wa Kigali",
      en: "City of Kigali",
      fr: "Ville de Kigali",
    },
    photoUrl: "https://www.kigalicity.gov.rw/fileadmin/user_upload/Kigali_city/Senior_Managers/Dusengiyumva_Samuel.jpg",
    sourceUrl: "https://www.kigalicity.gov.rw/about/senior-managers",
    contacts: [
      { kind: "phone", label: "Hotline y'Umujyi wa Kigali", value: "3260" },
      { kind: "email", label: "Imeri y'Umujyi wa Kigali", value: "info@kigalicity.gov.rw" },
      { kind: "website", label: "Urubuga rw'Umujyi wa Kigali", value: "https://www.kigalicity.gov.rw" },
      { kind: "social", label: "Umujyi wa Kigali kuri X", value: "https://x.com/CityofKigali" },
      { kind: "social", label: "Umujyi wa Kigali kuri YouTube", value: "https://www.youtube.com/channel/UCod_oe8CXw8G3v0R3nlNdFQ" },
    ],
  },
  "RW-P2": {
    id: "southern-governor",
    name: "Alice KAYITESI",
    title: {
      rw: "Guverineri w'Intara y'Amajyepfo",
      en: "Governor of the Southern Province",
      fr: "Gouverneure de la Province du Sud",
    },
    unit: {
      rw: "Intara y'Amajyepfo",
      en: "Southern Province",
      fr: "Province du Sud",
    },
    photoUrl: "https://www.southernprovince.gov.rw/fileadmin/user_upload/southernprovince/AMAFOTO_Y_ABAKOZI/Umuyobozi_mukuru.jpg",
    sourceUrl: "https://www.southernprovince.gov.rw/intara/menya-intara",
    contacts: [
      { kind: "phone", label: "Telefone y'ibiro by'Intara", value: "+250788380140" },
      { kind: "email", label: "Imeri y'Intara y'Amajyepfo", value: "info@southernprovince.gov.rw" },
      { kind: "website", label: "Urubuga rw'Intara y'Amajyepfo", value: "https://www.southernprovince.gov.rw" },
      { kind: "social", label: "Intara y'Amajyepfo kuri X", value: "https://x.com/RwandaSouth/" },
      { kind: "social", label: "Intara y'Amajyepfo kuri Instagram", value: "https://www.instagram.com/southrwanda/" },
      { kind: "social", label: "Intara y'Amajyepfo kuri YouTube", value: "https://www.youtube.com/channel/UCyVpAcazSm54cPTdilpIfag" },
      { kind: "social", label: "Intara y'Amajyepfo kuri TikTok", value: "https://www.tiktok.com/@southernprovince1" },
    ],
  },
  "RW-P3": {
    id: "western-governor",
    name: "NTIBITURA Jean Bosco",
    title: {
      rw: "Guverineri w'Intara y'Iburengerazuba",
      en: "Governor of the Western Province",
      fr: "Gouverneur de la Province de l'Ouest",
    },
    unit: {
      rw: "Intara y'Iburengerazuba",
      en: "Western Province",
      fr: "Province de l'Ouest",
    },
    photoUrl: "https://www.westernprovince.gov.rw/fileadmin/user_upload/westernprovince/Abayobozi_Images/Governor_.jpg",
    sourceUrl: "https://www.westernprovince.gov.rw/en/province/about",
    contacts: [
      { kind: "phone", label: "Telefone y'ibiro by'Intara", value: "3639" },
      { kind: "email", label: "Imeri y'Intara", value: "info@westernprovince.gov.rw" },
      { kind: "email", label: "Imeri y'ibiro bya Guverineri", value: "governor@westernprovince.gov.rw" },
      { kind: "website", label: "Urubuga rw'Intara y'Iburengerazuba", value: "https://www.westernprovince.gov.rw" },
      { kind: "social", label: "Intara y'Iburengerazuba kuri X", value: "https://x.com/RwandaWest" },
      { kind: "social", label: "Intara y'Iburengerazuba kuri Facebook", value: "https://www.facebook.com/WesternProvinceRwanda/" },
      { kind: "social", label: "Intara y'Iburengerazuba kuri YouTube", value: "https://www.youtube.com/channel/UCuezqNAXDA9gu55DjU-V9ug" },
    ],
  },
  "RW-P4": {
    id: "northern-governor",
    name: "MUGABOWAGAHUNDE Maurice",
    title: {
      rw: "Guverineri w'Intara y'Amajyaruguru",
      en: "Governor of the Northern Province",
      fr: "Gouverneur de la Province du Nord",
    },
    unit: {
      rw: "Intara y'Amajyaruguru",
      en: "Northern Province",
      fr: "Province du Nord",
    },
    photoUrl: "https://www.northernprovince.gov.rw/fileadmin/_processed_/6/1/csm_New_Governor-Maurice_02_02bcf4c557.jpg",
    sourceUrl: "https://www.northernprovince.gov.rw/en/province/translate-to-english-ubuyobozi-bwintara",
    contacts: [
      { kind: "phone", label: "Telefone y'ibiro by'Intara", value: "+250788459363" },
      { kind: "email", label: "Imeri y'Intara y'Amajyaruguru", value: "info@northernprovince.gov.rw" },
      { kind: "website", label: "Urubuga rw'Intara y'Amajyaruguru", value: "https://www.northernprovince.gov.rw" },
      { kind: "social", label: "Intara y'Amajyaruguru kuri X", value: "https://x.com/rwandanorth" },
      { kind: "social", label: "Intara y'Amajyaruguru kuri Instagram", value: "https://www.instagram.com/rwandanorth/" },
      { kind: "social", label: "Intara y'Amajyaruguru kuri Facebook", value: "https://www.facebook.com/RwandaNorth" },
    ],
  },
  "RW-P5": {
    id: "eastern-governor",
    name: "PUDENCE RUBINGISA",
    title: {
      rw: "Guverineri w'Intara y'Iburasirazuba",
      en: "Governor of the Eastern Province",
      fr: "Gouverneur de la Province de l'Est",
    },
    unit: {
      rw: "Intara y'Iburasirazuba",
      en: "Eastern Province",
      fr: "Province de l'Est",
    },
    photoUrl: "https://www.easternprovince.gov.rw/fileadmin/user_upload/easternprovince/Profile_photo/PUDENCE2.jpeg",
    sourceUrl: "https://www.easternprovince.gov.rw/intara/menya-intara-1",
    contacts: [
      { kind: "phone", label: "Hotline y'Intara y'Iburasirazuba", value: "3532" },
      { kind: "email", label: "Imeri y'Intara y'Iburasirazuba", value: "info@easternprovince.gov.rw" },
      { kind: "website", label: "Urubuga rw'Intara y'Iburasirazuba", value: "https://www.easternprovince.gov.rw" },
      { kind: "social", label: "Pudence Rubingisa kuri X", value: "https://x.com/PudenceR" },
    ],
  },
};

export function regionalLeaderForScope(scopeCode: string): SeniorLeaderCard | null {
  const provinceCode = scopeCode.split("-").slice(0, 2).join("-");
  return REGIONAL_LEADERS[provinceCode] ?? null;
}
