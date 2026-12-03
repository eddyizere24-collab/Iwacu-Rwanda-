import type { AssistantSource } from "./contracts";

/**
 * Reviewed, source-bound knowledge about the President of the Republic, Paul Kagame.
 *
 * Collected 2026-12-03 from the Government of Rwanda's own pages, the National Electoral Commission
 * and named international/press sources. Each sub-topic names its sources; a model never rewrites these
 * answers and nothing here is filled in from memory.
 *
 * Deliberately NOT included: an office phone number or an email address. The official pages
 * (gov.rw/president, paulkagame.rw, presidency.gov.rw) publish none, so the assistant says so instead of inventing one.
 */

type Language = "rw" | "en" | "fr";
type Text = Record<Language, string>;

export const PRESIDENT_SUBTOPICS = ["profile", "family", "struggle", "presidency", "roles", "contact"] as const;
export type PresidentSubtopic = (typeof PRESIDENT_SUBTOPICS)[number];

export const PRESIDENT_OFFICIAL_LINKS: ReadonlyArray<{ label: string; url: string }> = [
  { label: "X: @PaulKagame", url: "https://twitter.com/PaulKagame" },
  { label: "Facebook: PresidentPaulKagame", url: "https://www.facebook.com/PresidentPaulKagame" },
  { label: "Instagram: paulkagame", url: "https://www.instagram.com/paulkagame/" },
  { label: "Flickr: paulkagame", url: "https://www.flickr.com/photos/paulkagame/albums" },
  { label: "Urugwiro Village (X): @UrugwiroVillage", url: "https://twitter.com/UrugwiroVillage" },
  { label: "paulkagame.rw", url: "https://www.paulkagame.rw/" },
  { label: "Podcast (SoundCloud)", url: "https://soundcloud.com/president-kagame" },
];

const src = {
  govPresident: {
    label: "Government of Rwanda — The President of the Republic",
    data_date: "2026-12-03",
    url: "https://www.gov.rw/president",
    trust_tier: "official_government",
  },
  govAbout: {
    label: "Government of Rwanda — About (history and presidency chronology)",
    data_date: null,
    url: "https://www.gov.rw/about",
    trust_tier: "official_government",
  },
  paulKagameSite: {
    label: "Paul Kagame — official website (biography and social media links)",
    data_date: "2026-12-03",
    url: "https://www.paulkagame.rw/biography/",
    trust_tier: "official_government",
  },
  nec: {
    label: "National Electoral Commission — Final results of the Presidential and Legislative elections, 22 July 2024",
    data_date: "2024-07-22",
    url: "https://nec.gov.rw/wp-content/uploads/2024/07/Elections-Results-22072024-1-English.pdf",
    trust_tier: "official_government",
  },
  reuters: {
    label: "Reuters (via CNBC Africa) — Kagame re-elected with 99.18%, turnout and excluded candidates, 18 July 2024",
    data_date: "2024-07-18",
    url: "https://cnbcafrica.com/2024/rwanda-president-kagame-reelected-with-99-18-of-votes",
    trust_tier: "reputable_publisher",
  },
  britannica: {
    label: "Encyclopaedia Britannica — Paul Kagame",
    data_date: null,
    url: "https://www.britannica.com/biography/Paul-Kagame",
    trust_tier: "reputable_publisher",
  },
  wikipedia: {
    label: "Wikipedia — Paul Kagame (born, family, presidency dates)",
    data_date: "2026-12-03",
    url: "https://en.wikipedia.org/wiki/Paul_Kagame",
    trust_tier: "other",
  },
  time: {
    label: "TIME — President Paul Kagame: Rwanda's Strong Man (exile, Ugandan army, RPF)",
    data_date: null,
    url: "https://content.time.com/time/subscriber/article/0,33009,2124429-2,00.html",
    trust_tier: "reputable_publisher",
  },
  bbFm: {
    label: "BB Kigali FM — President Kagame on his early life as a refugee",
    data_date: null,
    url: "https://bbkigalifm.com/en/politics/president-kagame",
    trust_tier: "reputable_publisher",
  },
  achievement: {
    label: "Academy of Achievement — Paul Kagame (exile, school, Rwigyema)",
    data_date: null,
    url: "https://achievement.org/achiever/paul-kagame",
    trust_tier: "other",
  },
  urugwiro: {
    label: "Village Urugwiro — the President's office, Kacyiru, Kigali",
    data_date: null,
    url: "https://en.wikipedia.org/wiki/Village_Urugwiro",
    trust_tier: "other",
  },
} satisfies Record<string, AssistantSource>;

interface Entry {
  title: Text;
  answer: Text;
  confidence: Text;
  sources: AssistantSource[];
  suggestions: Record<Language, string[]>;
}

const attribution: Text = {
  rw: "Amakuru yakusanyijwe ku wa 03/12/2026 ku masoko yatanzwe; ibyo ntayabonye ntibyongeweho.",
  en: "Collected on 3 December 2026 from the listed sources; nothing that was not found there has been added.",
  fr: "Informations rassemblées le 3 décembre 2026 à partir des sources citées ; rien d'autre n'a été ajouté.",
};

const entries: Record<PresidentSubtopic, Entry> = {
  profile: {
    title: { rw: "Paul Kagame, Perezida wa Repubulika", en: "Paul Kagame, President of the Republic", fr: "Paul Kagame, Président de la République" },
    answer: {
      rw: "Paul Kagame ni Perezida wa Repubulika y'u Rwanda kuva ku wa 22 Mata 2000. Yavutse ku wa 23 Ukwakira 1957 i Tambwe, mu Ntara y'Amajyepfo y'ubu. Nk'uko urubuga rwa Guverinoma rubivuga, guhera mu 1990 yayoboye ingabo za RPF zakoze urugamba rwo kubohora igihugu, kandi RPF yahagaritse Jenoside yakorewe Abatutsi mu 1994. Mu mirimo ya Afurika n'isi: yayoboye Umuryango wa Afurika yunze Ubumwe mu 2018–2019, yayoboye Umuryango w'Afurika y'Iburasirazuba kuva mu 2018 kugeza mu 2021, kandi yabaye Umuyobozi wa Commonwealth (Chair-in-Office) imyaka ibiri uhereye mu 2022. Ibyo Guverinoma ye ishyize imbere ni amahoro n'ubwiyunge, imbaraga z'abagore, ishoramari n'ubucuruzi, no kugeza ikoranabuhanga ku Banyarwanda.",
      en: "Paul Kagame has been President of the Republic of Rwanda since 22 April 2000. He was born on 23 October 1957 in Tambwe, in what is now the Southern Province. According to the Government of Rwanda's website, from 1990 he commanded the RPF forces that fought the liberation struggle, and the RPF halted the 1994 Genocide against the Tutsi. He chaired the African Union in 2018–2019 and the East African Community from 2018 to 2021, and served as Commonwealth Chair-in-Office for two years from 2022. His administration's stated priorities are peace and reconciliation, women's empowerment, investment and entrepreneurship, and access to information technology.",
      fr: "Paul Kagame est Président de la République du Rwanda depuis le 22 avril 2000. Il est né le 23 octobre 1957 à Tambwe, dans l'actuelle Province du Sud. Selon le site du Gouvernement du Rwanda, il a commandé à partir de 1990 les forces du FPR qui ont mené la lutte de libération, et le FPR a mis fin au génocide perpétré contre les Tutsi en 1994. Il a présidé l'Union africaine en 2018-2019 et la Communauté d'Afrique de l'Est de 2018 à 2021, et a été président en exercice du Commonwealth pendant deux ans à partir de 2022. Les priorités affichées de son administration sont la paix et la réconciliation, l'autonomisation des femmes, l'investissement et l'entrepreneuriat, et l'accès aux technologies de l'information.",
    },
    confidence: {
      rw: "Bishingiye ku rubuga rwa Guverinoma (gov.rw/president) n'amakuru y'amavuko ya Britannica na Wikipedia.",
      en: "Based on the Government of Rwanda's President page, with birth details from Britannica and Wikipedia.",
      fr: "D'après la page du Président sur le site du Gouvernement, avec les détails de naissance de Britannica et Wikipedia.",
    },
    sources: [src.govPresident, src.britannica, src.wikipedia],
    suggestions: {
      rw: ["Umuryango wa Perezida Kagame", "Uruhare rwa Perezida Kagame mu rugamba rwo kubohora igihugu", "Imbuga nkoranyambaga za Perezida"],
      en: ["President Kagame's family and early life", "His role in the liberation struggle", "His official social media"],
      fr: ["La famille et l'enfance du Président", "Son rôle dans la lutte de libération", "Ses réseaux sociaux officiels"],
    },
  },
  family: {
    title: { rw: "Umuryango n'ubuto bwa Perezida Kagame", en: "President Kagame's family and early life", fr: "La famille et l'enfance du Président Kagame" },
    answer: {
      rw: "Paul Kagame yavutse ku wa 23 Ukwakira 1957 i Tambwe, mu Ntara y'Amajyepfo y'ubu, kandi ni we muto mu bana batandatu. Se ni Deogratias Rutagambwa na nyina ni Asteria; bombi bapfuye. Umuryango we wahunze urugomo rwibasiraga Abatutsi ujya mu buhungiro muri Uganda ubwo yari akiri umwana muto (ibitabo bivuga imyaka hagati ya 2 na 4; we ubwe yavuze ko yari afite imyaka ine mu 1961). Yakuriye mu nkambi y'impunzi mu burengerazuba bwa Uganda, ahatangira amashuri abanza, ahahurira na Fred Rwigema, bazaba inshuti magara bakanafatanya urugamba. Yavuze ko afite imyaka cumi n'ibiri yabajije se impamvu bari mu nkambi bagaburirwa ibyo bagenerwa buri cyumweru; se yapfuye afite imyaka cumi n'itanu. Yashakanye na Jeannette Nyiramongi mu 1989, bafite abana bane. Yize amasomo y'ubuyobozi bwa gisirikare muri Command and General Staff College i Fort Leavenworth, muri Kansas.",
      en: "Paul Kagame was born on 23 October 1957 in Tambwe, in what is now the Southern Province, and is the youngest of six children. His father was Deogratias Rutagambwa and his mother Asteria; both have died. His family fled the violence against Tutsi and went into exile in Uganda while he was a small child (sources give an age between 2 and 4; he himself has said he was four, in 1961). He grew up in a refugee camp in western Uganda, began primary school there and met Fred Rwigema, who became his close friend and comrade in the struggle. He has said that at about twelve he asked his father why the family lived in the camp on weekly rations; his father died when he was fifteen. He married Jeannette Nyiramongi in 1989 and they have four children. He studied at the Command and General Staff College at Fort Leavenworth, Kansas.",
      fr: "Paul Kagame est né le 23 octobre 1957 à Tambwe, dans l'actuelle Province du Sud, et est le plus jeune de six enfants. Son père était Deogratias Rutagambwa et sa mère Asteria ; tous deux sont décédés. Sa famille a fui les violences contre les Tutsi et s'est exilée en Ouganda alors qu'il était très jeune (les sources donnent un âge entre 2 et 4 ans ; lui-même a dit qu'il avait quatre ans, en 1961). Il a grandi dans un camp de réfugiés dans l'ouest de l'Ouganda, y a commencé l'école primaire et y a rencontré Fred Rwigema, devenu son ami proche et compagnon de lutte. Il a raconté qu'à environ douze ans il avait demandé à son père pourquoi la famille vivait au camp avec des rations hebdomadaires ; son père est mort quand il avait quinze ans. Il a épousé Jeannette Nyiramongi en 1989 et ils ont quatre enfants. Il a suivi une formation au Command and General Staff College de Fort Leavenworth, au Kansas.",
    },
    confidence: {
      rw: "Amakuru y'umuryango n'ubuto ni ay'ibitangazamakuru n'inyandiko z'ubuzima bwe; ibyo yivugiye ubwe byagaragajwe. Imyaka yari afite ubwo bahunga ntihuriweho n'amasoko yose.",
      en: "Family and early-life details come from press and biographical sources; what he has said himself is marked. The age at which the family fled differs between sources.",
      fr: "Les détails familiaux viennent de sources de presse et biographiques ; ce qu'il a dit lui-même est indiqué. L'âge de la fuite varie selon les sources.",
    },
    sources: [src.wikipedia, src.britannica, src.achievement, src.time, src.bbFm],
    suggestions: {
      rw: ["Urugamba rwo kubohora igihugu", "Perezida Kagame yabaye Perezida ryari?", "Imbuga nkoranyambaga za Perezida"],
      en: ["The liberation struggle", "When did he become President?", "His official social media"],
      fr: ["La lutte de libération", "Quand est-il devenu Président ?", "Ses réseaux sociaux officiels"],
    },
  },
  struggle: {
    title: { rw: "Urugamba rwo kubohora igihugu (1990–1994)", en: "The liberation struggle (1990–1994)", fr: "La lutte de libération (1990-1994)" },
    answer: {
      rw: "Nyuma y'ubuhungiro, Kagame na Fred Rwigema binjiye mu ngabo za Yoweri Museveni zafashe Kampala mu 1986; Kagame yabaye umukuru w'ubutasi bwa gisirikare. Nk'uko Guverinoma y'u Rwanda ibivuga, RANU yashinzwe mu 1979 n'impunzi, mu 1987 ihinduka RPF-Inkotanyi. Ku wa 1 Ukwakira 1990 RPF yatangije urugamba rwo kubohora igihugu. Rwigema yapfuye ku munsi wa kabiri; Kagame wari mu masomo ya gisirikare i Fort Leavenworth ahita agaruka afata ubuyobozi bw'ingabo. Ku wa 4 Kanama 1993 RPF n'ubutegetsi bwariho basinye Amasezerano y'Amahoro ya Arusha. Ku wa 4 Nyakanga 1994 ingabo za RPA zafashe Kigali, kandi Guverinoma ivuga ko zahagaritse Jenoside yakorewe Abatutsi. Nyuma yaho Kagame yabaye Visi-Perezida na Minisitiri w'Ingabo, kugeza ubwo abaye Perezida mu 2000.",
      en: "After exile, Kagame and Fred Rwigema joined Yoweri Museveni's army, which took Kampala in 1986; Kagame became head of military intelligence. According to the Government of Rwanda, RANU was formed by refugees in 1979 and became the RPF-Inkotanyi in 1987. On 1 October 1990 the RPF launched the armed liberation struggle. Rwigema died on the second day; Kagame, who was on a military course at Fort Leavenworth, returned and took command. On 4 August 1993 the RPF and the then government signed the Arusha Peace Agreement. On 4 July 1994 RPA forces took Kigali, and the Government states they stopped the Genocide against the Tutsi. Kagame then served as Vice-President and Minister of Defence until he became President in 2000.",
      fr: "Après l'exil, Kagame et Fred Rwigema ont rejoint l'armée de Yoweri Museveni, qui a pris Kampala en 1986 ; Kagame est devenu chef du renseignement militaire. Selon le Gouvernement du Rwanda, la RANU a été créée par des réfugiés en 1979 et est devenue le FPR-Inkotanyi en 1987. Le 1er octobre 1990, le FPR a lancé la lutte armée de libération. Rwigema est mort le deuxième jour ; Kagame, qui suivait un stage militaire à Fort Leavenworth, est revenu et a pris le commandement. Le 4 août 1993, le FPR et le gouvernement d'alors ont signé l'Accord de paix d'Arusha. Le 4 juillet 1994, les forces de l'APR ont pris Kigali et le Gouvernement indique qu'elles ont mis fin au génocide perpétré contre les Tutsi. Kagame a ensuite été vice-président et ministre de la Défense jusqu'à devenir président en 2000.",
    },
    confidence: {
      rw: "Amateka ya RPF n'ay'ukuboza 1994 ni uko Guverinoma ibivuga; ibyo mu buzima bwa Kagame bishingiye kuri TIME, Britannica na Wikipedia. Ntibiba isimbura inyandiko z'amateka zirambuye.",
      en: "The RPF and 1994 account is the Government of Rwanda's own; details of Kagame's path come from TIME, Britannica and Wikipedia. It is not a substitute for detailed historical records.",
      fr: "Le récit du FPR et de 1994 est celui du Gouvernement du Rwanda ; le parcours de Kagame vient de TIME, Britannica et Wikipedia. Il ne remplace pas des documents historiques détaillés.",
    },
    sources: [src.govPresident, src.govAbout, src.time, src.britannica, src.wikipedia],
    suggestions: {
      rw: ["Ni iki cyabaye ku wa 4 Nyakanga 1994?", "Amasezerano ya Arusha yari agamije iki?", "Umuryango wa Perezida Kagame"],
      en: ["What happened on 4 July 1994?", "What was the Arusha agreement for?", "President Kagame's family and early life"],
      fr: ["Que s'est-il passé le 4 juillet 1994 ?", "Quel était l'objectif des accords d'Arusha ?", "La famille et l'enfance du Président"],
    },
  },
  presidency: {
    title: { rw: "Kuyobora igihugu n'amatora", en: "His presidency and elections", fr: "La présidence et les élections" },
    answer: {
      rw: "Paul Kagame yabaye Perezida wa Repubulika ku wa 22 Mata 2000, asimbuye Pasteur Bizimungu. Guverinoma ivuga ko yatorewe kuyobora u Rwanda mu 2003, yongera gutorwa mu 2010 no mu 2017. Mu matora yo ku wa 15 Nyakanga 2024, Komisiyo y'Igihugu y'Amatora yatangaje ko yatsinze ku kigero cya 99,18% by'amajwi; Frank Habineza yagize 0,50% na Philippe Mpayimana 0,32%. Abitabiriye amatora ni 98,2% (nk'uko Reuters yabitangaje). Komisiyo yavuze ko hari abandi bakandida batemerewe kuko batujuje ibisabwa, naho imiryango imwe yo kurengera uburenganzira bwa muntu yabinenze.",
      en: "Paul Kagame became President of the Republic on 22 April 2000, succeeding Pasteur Bizimungu. The Government states he was elected in 2003 and re-elected in 2010 and 2017. In the election of 15 July 2024 the National Electoral Commission announced that he won 99.18% of the vote; Frank Habineza received 0.50% and Philippe Mpayimana 0.32%. Turnout was reported at 98.2% (Reuters). The Commission said some other applicants did not meet the requirements, a decision some human-rights organisations criticised.",
      fr: "Paul Kagame est devenu Président de la République le 22 avril 2000, succédant à Pasteur Bizimungu. Le Gouvernement indique qu'il a été élu en 2003 puis réélu en 2010 et 2017. À l'élection du 15 juillet 2024, la Commission électorale nationale a annoncé qu'il avait obtenu 99,18 % des voix ; Frank Habineza a obtenu 0,50 % et Philippe Mpayimana 0,32 %. La participation a été de 98,2 % (Reuters). La Commission a indiqué que d'autres candidats ne remplissaient pas les conditions, une décision critiquée par certaines organisations de défense des droits humains.",
    },
    confidence: {
      rw: "Amajwi ni ay'Komisiyo y'Igihugu y'Amatora (itangazo ryo ku wa 22/07/2024); ikigero cy'abitabiriye na bimwe mu bindi ni ibya Reuters.",
      en: "Results are from the National Electoral Commission (22 July 2024 release); turnout and the note on excluded candidates are from Reuters.",
      fr: "Les résultats viennent de la Commission électorale nationale (communiqué du 22 juillet 2024) ; la participation et la remarque sur les candidats écartés viennent de Reuters.",
    },
    sources: [src.nec, src.reuters, src.govAbout, src.wikipedia],
    suggestions: {
      rw: ["Imirimo Perezida Kagame yagize mu muryango w'Afurika", "Umuryango wa Perezida Kagame", "Urugamba rwo kubohora igihugu"],
      en: ["His roles in Africa and the Commonwealth", "President Kagame's family and early life", "The liberation struggle"],
      fr: ["Ses rôles en Afrique et au Commonwealth", "La famille et l'enfance du Président", "La lutte de libération"],
    },
  },
  roles: {
    title: { rw: "Imirimo yindi y'Umukuru w'Igihugu", en: "His other roles", fr: "Ses autres fonctions" },
    answer: {
      rw: "Nk'uko urubuga rwa Guverinoma rubivuga, Perezida Kagame ni Umukuru w'Igihugu, manda ni imyaka itanu ishobora kongerwa rimwe. Ni Umuhuza (Champion) w'Umuryango wa Afurika yunze Ubumwe ku mari y'imbere mu gihugu itunga ubuzima (Domestic Health Financing). Yayoboye Umuryango wa Afurika yunze Ubumwe mu 2018–2019, Umuryango w'Afurika y'Iburasirazuba kuva mu 2018 kugeza mu 2021, kandi yari Umuyobozi wa Commonwealth (Chair-in-Office) imyaka ibiri uhereye mu 2022. Ni no mu bayobora hamwe n'abandi (Co-Chair) Komisiyo ya Broadband y'Iterambere Rirambye.",
      en: "According to the Government of Rwanda's website, President Kagame is Head of State, serving a five-year term that can be renewed once. He is the African Union Champion for Domestic Health Financing. He chaired the African Union in 2018–2019 and the East African Community from 2018 to 2021, and was Commonwealth Chair-in-Office for two years from 2022. He is also Co-Chair of the Broadband Commission for Sustainable Development.",
      fr: "Selon le site du Gouvernement du Rwanda, le Président Kagame est chef de l'État, pour un mandat de cinq ans renouvelable une fois. Il est Champion de l'Union africaine pour le financement national de la santé. Il a présidé l'Union africaine en 2018-2019 et la Communauté d'Afrique de l'Est de 2018 à 2021, et a été président en exercice du Commonwealth pendant deux ans à partir de 2022. Il est aussi coprésident de la Commission sur le large bande pour le développement durable.",
    },
    confidence: {
      rw: "Bishingiye gusa ku rupapuro rwa Guverinoma y'u Rwanda ku Mukuru w'Igihugu.",
      en: "Based only on the Government of Rwanda's page on the President.",
      fr: "Fondé uniquement sur la page du Gouvernement du Rwanda consacrée au Président.",
    },
    sources: [src.govPresident],
    suggestions: {
      rw: ["Perezida Kagame ni nde?", "Imbuga nkoranyambaga za Perezida", "Amatora yo mu 2024"],
      en: ["Who is President Kagame?", "His official social media", "The 2024 election"],
      fr: ["Qui est le Président Kagame ?", "Ses réseaux sociaux officiels", "L'élection de 2024"],
    },
  },
  contact: {
    title: { rw: "Uko wagera ku Mukuru w'Igihugu", en: "How to reach the President", fr: "Comment joindre le Président" },
    answer: {
      rw: "Nimero ya telefone cyangwa email by'ibiro by'Umukuru w'Igihugu ntibitangazwa ku mbuga zemewe nasuzumye (gov.rw, paulkagame.rw na presidency.gov.rw), ni yo mpamvu ntazihimba. Imbuga ze zemewe ni: X @PaulKagame, Facebook «PresidentPaulKagame», Instagram «paulkagame», Flickr «paulkagame» n'urubuga paulkagame.rw. Ibiro bye bikorera kuri Village Urugwiro, i Kacyiru mu Mujyi wa Kigali, kandi konti ya @UrugwiroVillage ni yo itangaza ibikorwa bya buri munsi. Ushaka kumwandikira, koresha izo mbuga zemewe cyangwa umuyoboro wa Guverinoma (gov.rw/contact).",
      en: "The President's office telephone number and email address are not published on the official pages I checked (gov.rw, paulkagame.rw and presidency.gov.rw), so I will not make any up. His official accounts are: X @PaulKagame, Facebook “PresidentPaulKagame”, Instagram “paulkagame”, Flickr “paulkagame” and the website paulkagame.rw. His office is at Village Urugwiro in Kacyiru, Kigali, and the @UrugwiroVillage account posts his daily activities. To write to him, use those official channels or the Government's contact page (gov.rw/contact).",
      fr: "Le numéro de téléphone et l'adresse e-mail du bureau du Président ne sont pas publiés sur les pages officielles consultées (gov.rw, paulkagame.rw et presidency.gov.rw) ; je n'en invente donc pas. Ses comptes officiels sont : X @PaulKagame, Facebook « PresidentPaulKagame », Instagram « paulkagame », Flickr « paulkagame » et le site paulkagame.rw. Son bureau se trouve à Village Urugwiro, à Kacyiru, Kigali, et le compte @UrugwiroVillage publie ses activités quotidiennes. Pour lui écrire, utilisez ces canaux officiels ou la page de contact du Gouvernement (gov.rw/contact).",
    },
    confidence: {
      rw: "Imbuga zemewe zakuwe ku rubuga rwa Guverinoma na paulkagame.rw. Nta nimero cyangwa email byemewe byatangajwe kuri izo mbuga.",
      en: "Official accounts taken from the Government's page and paulkagame.rw. No official phone number or email is published there.",
      fr: "Comptes officiels relevés sur la page du Gouvernement et paulkagame.rw. Aucun téléphone ni e-mail officiel n'y est publié.",
    },
    sources: [src.govPresident, src.paulKagameSite, src.urugwiro],
    suggestions: {
      rw: ["Perezida Kagame ni nde?", "Umuryango wa Perezida Kagame", "Urugamba rwo kubohora igihugu"],
      en: ["Who is President Kagame?", "President Kagame's family and early life", "The liberation struggle"],
      fr: ["Qui est le Président Kagame ?", "La famille et l'enfance du Président", "La lutte de libération"],
    },
  },
};

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[’‘]/g, "'").replace(/[!?.,;:()[\]{}«»"]/g, " ")
    .replace(/\s+/g, " ").trim();
}

/** The President himself (not "president of a parliament", cooperative, etc.). */
const PRESIDENT_ANCHOR =
  /\b(paul kagame|kagame paul|perezida kagame|perezida paul|president kagame|president paul|h e kagame|perezida wa repubulika|perezida w'u rwanda|perezida w'urwanda|perezida wa u rwanda|umukuru w'igihugu|president of rwanda|rwandan president|president of the republic|head of state of rwanda|president du rwanda|president de la republique|chef de l'etat du rwanda|village urugwiro|urugwiro village)\b/;

/** A bare surname is only the President when the question is short; "Kagame Jean wo ku Gisozi" is somebody else. */
function mentionsPresident(value: string): boolean {
  if (PRESIDENT_ANCHOR.test(value)) return true;
  return /\bkagame\b/.test(value) && value.split(" ").length <= 4;
}

const SUBTOPIC_PATTERNS: ReadonlyArray<readonly [PresidentSubtopic, RegExp]> = [
  ["contact", /\b(imbuga ze|nimero ye|imeri ye|nimero|telefone|telephone|phone|numero|contact|email|imeri|amayimeri|e-mail|mail|address|aderesi|adresse|office|ibiro|urugwiro|instagram|facebook|twitter|x\.com|flickr|youtube|imbuga nkoranyambaga|social media|reseaux sociaux|website|urubuga|handle|how to reach|how can i reach|how to contact|kumugeraho|kumwandikira|wandikira|guhamagara|joindre|ecrire)\b/],
  ["family", /\b(umuryango we|ubuto bwe|umuryango|muryango|family|famille|wife|umugore|madamu|jeannette|abana|children|enfants|father|nyina|data wabo|mother|ubuto|childhood|enfance|early life|avuka|yavutse|yavukiye|born|amavuko|birth|naissance|exile|ubuhungiro|refugee|impunzi|inkambi|camp|uganda|yakuriye|grew up|ou est il ne|se wa|se we)\b/],
  ["struggle", /\b(urugamba rwe|urugamba|inkotanyi|rpf|rpa|fpr|apr|liberation|struggle|liberer|lutte|kubohora|rwigema|rwigyema|1990|1993|1994|arusha|military|gisirikare|commander|umugaba|ingabo|army|armee|museveni|fort leavenworth)\b/],
  ["presidency", /\b(amatora ye|amatora|election|elections|elu|re-elected|reelected|votes|amajwi|manda|term|mandat|kuyobora igihugu|yabaye perezida|became president|devenu president|since when|kuva ryari|mu 2000|2003|2010|2017|2024|bizimungu)\b/],
  ["roles", /\b(imirimo|roles?|fonctions?|african union|afurika yunze ubumwe|union africaine|commonwealth|east african community|eac|champion|broadband|chair|chairman|yayoboye|umuyobozi wa|priorities|ibyo ashyize imbere|imihigo ye)\b/],
];

/** True when the visitor is asking about the President himself. */
export function isPresidentKnowledgeQuery(query: string): boolean {
  return mentionsPresident(normalize(query));
}

/** A short follow-up inside a President conversation ("umuryango we", "mbwira byinshi", "imbuga ze"). */
function isPresidentFollowUp(value: string): boolean {
  return /^(?:mbwira byinshi|bwira byinshi|komeza|ibindi|ibindi se|sobanura|nsobanurira|tell me more|more|and his family|what about his family|et sa famille|plus d'informations|umuryango we|imbuga ze|nimero ye|amatora ye|urugamba rwe|ubuto bwe)$/.test(value)
    || SUBTOPIC_PATTERNS.some(([, pattern]) => pattern.test(value)) && /\b(we|ye|his|sa|son|ses|him|lui)\b/.test(value);
}

export function resolvePresidentSubtopic(query: string, previousTopic?: string | null): PresidentSubtopic | null {
  const value = normalize(query);
  if (!value) return null;
  const anchored = mentionsPresident(value);
  const inConversation = previousTopic === "president";
  if (!anchored && !(inConversation && isPresidentFollowUp(value))) return null;
  for (const [subtopic, pattern] of SUBTOPIC_PATTERNS) {
    if (pattern.test(value)) return subtopic;
  }
  return "profile";
}

function languageOf(query: string): Language {
  const value = normalize(query);
  if (/^(?:qui\b|que\b|quel\b|quelle\b|quels\b|comment\b|quand\b|ou\b|parle\b|parlez\b|presente\b)|\b(le president|la famille|sa famille|ses reseaux|president du rwanda|president de la republique|l'enfance|la lutte)\b/.test(value)) return "fr";
  if (/^(?:who\b|what\b|when\b|where\b|how\b|tell me\b|is\b|did\b|does\b|can you\b)|\b(president of|his family|the president|rwandan president|early life|social media)\b/.test(value)) return "en";
  return "rw";
}

export interface PresidentKnowledgeReply {
  subtopic: PresidentSubtopic;
  answer: string;
  confidenceLabel: string;
  sources: AssistantSource[];
  suggestions: string[];
}

export function getPresidentKnowledgeReply(subtopic: PresidentSubtopic, query: string): PresidentKnowledgeReply {
  const entry = entries[subtopic];
  const language = languageOf(query);
  return {
    subtopic,
    answer: entry.answer[language],
    confidenceLabel: entry.confidence[language] + " " + attribution[language],
    sources: entry.sources,
    suggestions: entry.suggestions[language],
  };
}

/** The reviewed profile text shown on the President's page (all three languages). */
export function presidentProfileSections(): Array<{ id: PresidentSubtopic; title: Text; text: Text }> {
  return (["profile", "family", "struggle", "presidency"] as const).map((id) => ({
    id,
    title: entries[id].title,
    text: entries[id].answer,
  }));
}
