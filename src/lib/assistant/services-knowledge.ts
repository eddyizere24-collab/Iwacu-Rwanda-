import type { AssistantSource } from "./contracts";

/**
 * Reviewed, source-bound answers about public services that citizens ask about most:
 * paying Mutuelle de Santé (mituweli), what Irembo is and how to use it, and the laws.
 *
 * Collected 2026-12-05 from RSSB, the Irembo support centre and The New Times (Feb 2026).
 * A model never rewrites these answers. Nothing here is filled in from memory:
 * premium amounts are NOT quoted because the 2026 reform changed them; the answer says where to check.
 * IWACU itself cannot take payments or file applications yet: the answers say so plainly.
 */
export type ServiceTopic = "service_mituweli" | "service_irembo" | "service_laws";
type Language = "rw" | "en" | "fr";
type Text = Record<Language, string>;

export const SERVICE_TOPICS: readonly ServiceTopic[] = ["service_mituweli", "service_irembo", "service_laws"];

export function isServiceTopic(value: unknown): value is ServiceTopic {
  return typeof value === "string" && (SERVICE_TOPICS as readonly string[]).includes(value);
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[’‘]/g, "'").replace(/[!?.,;:()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
}

export function resolveServiceTopic(query: string): ServiceTopic | null {
  const value = normalize(query);
  if (/\b(mituweli|mituelle|mutuelle|mutuel|cbhi|mutuweli|community based health insurance)\b/.test(value)) return "service_mituweli";
  if (/\birembo\b/.test(value)) return "service_irembo";
  if (/\b(amategeko|itegeko|uburenganzira bwanjye|my rights|the law|laws|lois|loi)\b/.test(value)
    && /\b(sobanurira|sobanura|wamfasha|nsobanukirwe|explain|explique|gusobanukirwa|understand)\b/.test(value)) return "service_laws";
  return null;
}

const sources: Record<string, AssistantSource> = {
  rssb: {
    label: "RSSB — Community Based Health Insurance (Mutuelle de Santé)",
    data_date: "2026-12-05",
    url: "https://rssb.rw/schemes/cbhi-scheme",
    trust_tier: "official_government",
  },
  irembo: {
    label: "Irembo support — How to pay for Community-Based Health Insurance (Mutuelle)",
    data_date: "2026-12-05",
    url: "https://support.irembo.gov.rw/en/support/solutions/articles/47001199252-how-to-apply-and-pay-for-community-based-health-insurance-mutuelle-",
    trust_tier: "official_government",
  },
  newTimes: {
    label: "The New Times — Mutuelle reforms ease payment burden with instalment option (25 Feb 2026)",
    data_date: "2026-02-25",
    url: "https://www.newtimes.co.rw/article/33601/news/health/mutuelle-reforms-ease-payment-burden-with-instalment-option/amp",
    trust_tier: "reputable_publisher",
  },
  iremboHome: {
    label: "Irembo — Government of Rwanda services portal",
    data_date: "2026-12-05",
    url: "https://irembo.gov.rw",
    trust_tier: "official_government",
  },
};

const MITUWELI: Record<Language, { answer: string; label: string; suggestions: string[] }> = {
  rw: {
    answer: [
      "Mituweli (Mutuelle de Santé) yishyurwa muri ubu buryo, nk'uko RSSB na Irembo babivuga:",
      "1) Kuri Irembo: jya kuri irembo.gov.rw cyangwa ukoreshe porogaramu ya Irembo, hitamo kwishyura Mituweli, ushyiremo numero y'indangamuntu y'umukuru w'urugo.",
      "2) Kuri telefone: ukoresheje kode za RSSB (nka *909# na *876# ku bakoresha MTN), cyangwa Mobile Money na Airtel Money.",
      "3) Ku bakozi b'Irembo (agents), Irembo yo ku rwego rw'akagari, mu Umurenge SACCO no muri banki.",
      "RSSB yatangaje ko ushobora kwishyura mu byiciro, ugatanga amafaranga ufite, ukivuza utararangiza yose. Ingano y'umusanzu iterwa n'icyiciro urugo ruherereyemo kandi uburyo bushya bw'ibyiciro butangira muri Nyakanga 2026, ni yo mpamvu ntavuze imibare: yibarize umuyobozi w'umudugudu wawe cyangwa RSSB.",
      "IWACU ntiyakira amafaranga ya Mituweli ubu; kwishyurira muri IWACU biraza vuba.",
    ].join("\n"),
    label: "Bishingiye ku rubuga rwa RSSB, ku bufasha bwa Irembo no kuri The New Times (Gashyantare 2026); byasuzumwe ku wa 5/12/2026.",
    suggestions: ["Irembo ni iki kandi nyikoresha nte?", "Ninde uyobora aho ndi?", "Mpa nimero z'ubutabazi"],
  },
  en: {
    answer: [
      "You can pay Mutuelle de Santé (mituweli) in these ways, according to RSSB and Irembo:",
      "1) On Irembo: go to irembo.gov.rw or use the Irembo app, choose Mutuelle de Santé payment and enter the head of household's ID number.",
      "2) By phone: with RSSB codes (such as *909# and *876# for MTN users), or Mobile Money and Airtel Money.",
      "3) At Irembo agents, Irembo at cell level, Umurenge SACCOs and banks.",
      "RSSB has said you may pay in instalments, paying what you have, and still receive treatment before the full amount is cleared. The premium depends on your household's category, and a revised category structure takes effect in July 2026, so no amounts are quoted here: ask your village leader or RSSB.",
      "IWACU cannot take Mutuelle payments yet; paying inside IWACU is coming soon.",
    ].join("\n"),
    label: "Based on RSSB, Irembo support and The New Times (Feb 2026); checked on 5 Dec 2026.",
    suggestions: ["What is Irembo and how do I use it?", "Who leads where I am?", "Give me the emergency numbers"],
  },
  fr: {
    answer: [
      "Vous pouvez payer la Mutuelle de Santé (mituweli) ainsi, selon RSSB et Irembo :",
      "1) Sur Irembo : irembo.gov.rw ou l'application Irembo, choisissez le paiement de la Mutuelle de Santé et saisissez le numéro d'identité du chef de ménage.",
      "2) Par téléphone : avec les codes RSSB (comme *909# et *876# pour MTN), ou Mobile Money et Airtel Money.",
      "3) Auprès des agents Irembo, d'Irembo au niveau de la cellule, des SACCO de secteur et des banques.",
      "RSSB a indiqué qu'on peut payer par tranches et être soigné avant d'avoir tout réglé. La cotisation dépend de la catégorie du ménage et une nouvelle structure entre en vigueur en juillet 2026 : aucun montant n'est donné ici, renseignez-vous auprès du chef de village ou de RSSB.",
      "IWACU ne peut pas encore encaisser la Mutuelle ; le paiement dans IWACU arrive bientôt.",
    ].join("\n"),
    label: "D'après RSSB, l'aide Irembo et The New Times (févr. 2026) ; vérifié le 5 déc. 2026.",
    suggestions: ["Qu'est-ce qu'Irembo ?", "Qui dirige là où je suis ?", "Numéros d'urgence"],
  },
};

const IREMBO: Record<Language, { answer: string; label: string; suggestions: string[] }> = {
  rw: {
    answer: [
      "Irembo ni urubuga rwa Leta y'u Rwanda rwo gusaba no kwishyura serivisi za Leta ukoresheje telefone cyangwa mudasobwa, utagombye kujya ku biro: irembo.gov.rw.",
      "Ushobora kandi kwifashisha abakozi b'Irembo (agents) n'Irembo yo ku rwego rw'akagari. Urugero, Mituweli iyishyurira kuri Irembo.",
      "IWACU ntiyasimbura Irembo: tugiye kugufasha gusobanukirwa intambwe zayo mu Kinyarwanda. Ibyo biraza vuba.",
    ].join("\n"),
    label: "Bishingiye ku rubuga rwa Irembo no ku rwa RSSB; byasuzumwe ku wa 5/12/2026.",
    suggestions: ["Nishyura nte mituweli?", "Ninde uyobora aho ndi?", "Mpa nimero z'ubutabazi"],
  },
  en: {
    answer: [
      "Irembo is the Government of Rwanda's portal for applying for and paying for public services from your phone or computer, without going to an office: irembo.gov.rw.",
      "You can also use Irembo agents and Irembo at cell level. For example, Mutuelle de Santé can be paid on Irembo.",
      "IWACU does not replace Irembo: we will help you understand its steps in Kinyarwanda. That is coming soon.",
    ].join("\n"),
    label: "Based on the Irembo portal and RSSB; checked on 5 Dec 2026.",
    suggestions: ["How do I pay Mutuelle de Santé?", "Who leads where I am?", "Give me the emergency numbers"],
  },
  fr: {
    answer: [
      "Irembo est le portail du gouvernement du Rwanda pour demander et payer des services publics depuis un téléphone ou un ordinateur, sans aller au bureau : irembo.gov.rw.",
      "Vous pouvez aussi passer par les agents Irembo et Irembo au niveau de la cellule. Par exemple, la Mutuelle de Santé se paie sur Irembo.",
      "IWACU ne remplace pas Irembo : nous vous aiderons à en comprendre les étapes en kinyarwanda. Cela arrive bientôt.",
    ].join("\n"),
    label: "D'après le portail Irembo et RSSB ; vérifié le 5 déc. 2026.",
    suggestions: ["Comment payer la Mutuelle de Santé ?", "Qui dirige là où je suis ?", "Numéros d'urgence"],
  },
};

const LAWS: Record<Language, { answer: string; label: string; suggestions: string[] }> = {
  rw: {
    answer: "Gusobanurira abantu amategeko n'uburenganzira bwabo mu Kinyarwanda cyoroshye ni serivisi iri mu byo tuzubaka, ariko ntiraboneka. Sinshaka kugusobanurira itegeko ntarabona amakuru yemejwe, kuko ushobora kwibeshya. Ku bibazo by'amategeko ubu, ubaze umuyobozi w'aho utuye cyangwa ikigo gishinzwe icyo kibazo.",
    label: "Iyi serivisi ntiraboneka; nta makuru y'amategeko yemejwe arashyirwa muri Iwacu AI.",
    suggestions: ["Ninde uyobora aho ndi?", "Nishyura nte mituweli?", "Mpa nimero z'ubutabazi"],
  },
  en: {
    answer: "Explaining laws and people's rights in simple Kinyarwanda is planned, but not available yet. I will not explain a law before I have verified material, because you could be misled. For legal questions today, ask your local leader or the institution responsible.",
    label: "This service is not available yet; no verified legal material has been added to Iwacu AI.",
    suggestions: ["Who leads where I am?", "How do I pay Mutuelle de Santé?", "Give me the emergency numbers"],
  },
  fr: {
    answer: "Expliquer les lois et les droits en kinyarwanda simple est prévu, mais pas encore disponible. Je n'expliquerai pas une loi sans documents vérifiés, car vous pourriez être induit en erreur. Pour une question juridique aujourd'hui, adressez-vous à votre responsable local ou à l'institution compétente.",
    label: "Ce service n'est pas encore disponible ; aucun texte juridique vérifié n'a été ajouté à Iwacu AI.",
    suggestions: ["Qui dirige là où je suis ?", "Comment payer la Mutuelle de Santé ?", "Numéros d'urgence"],
  },
};

export function getServiceReply(topic: ServiceTopic, language: Language): {
  topic: ServiceTopic; answer: string; confidenceLabel: string; sources: AssistantSource[]; suggestions: string[];
} {
  if (topic === "service_mituweli") {
    const t = MITUWELI[language];
    return { topic, answer: t.answer, confidenceLabel: t.label, sources: [sources.rssb, sources.irembo, sources.newTimes], suggestions: t.suggestions };
  }
  if (topic === "service_irembo") {
    const t = IREMBO[language];
    return { topic, answer: t.answer, confidenceLabel: t.label, sources: [sources.iremboHome, sources.rssb], suggestions: t.suggestions };
  }
  const t = LAWS[language];
  return { topic, answer: t.answer, confidenceLabel: t.label, sources: [], suggestions: t.suggestions };
}
