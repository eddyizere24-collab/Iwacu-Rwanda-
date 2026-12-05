import assert from "node:assert/strict";
import test from "node:test";
import { getMinistriesKnowledgeReply, isMinistriesKnowledgeQuery, resolveMinistriesSubtopic } from "./ministries-knowledge";
import { getCuratedKnowledgeReply, resolveKnowledgeTopic } from "./knowledge";

test("ministry and Cabinet questions are routed to the Phase 1 knowledge module in rw/en/fr", () => {
  const cases: Array<[string,string]> = [
    ["U Rwanda rufite minisiteri zingahe?","count"],
    ["Who is the Minister of Public Service and Labour?","ministry:mifotra"],
    ["Qui est le ministre de la Santé ?","ministry:moh"],
    ["Qui est le ministre de l’Intérieur ?","ministry:mininter"],
    ["Quel est le rôle du ministère de l’Environnement ?","ministry:moe"],
    ["Minisiteri y'Ubutegetsi bw'Igihugu ishinzwe iki?","ministry:minaloc"],
    ["What is the role of the Minister of Health?","ministry:moh"],
    ["Inshingano za Minisitiri w'Ubuzima ni izihe?","ministry:moh"],
    ["Who is the Prime Minister of Rwanda?","prime_minister"],
    ["Umunyamabanga wa Leta ushinzwe Uburezi ni nde?","state:mineduc"],
    ["Qui sont les ministres d’État du Rwanda ?","state_ministers"],
    ["Abanyamabanga ba Leta ni bangahe?","state_count"],
    ["How many Ministers of State are there?","state_count"],
    ["Combien de ministres d’État y a-t-il ?","state_count"],
    ["Itandukaniro hagati y'Umunyamabanga wa Leta n'Umunyamabanga Uhoraho ni irihe?","government_roles"],
    ["What is a Permanent Secretary in a ministry?","government_roles"],
    ["Quelle est la différence entre un ministre d’État et un secrétaire permanent ?","government_roles"],
    ["Itegeko Nshinga risobanura rite ishyirwaho rya Guverinoma?","government_framework"],
    ["How are ministers appointed in Rwanda?","government_framework"],
    ["Minisitiri wa MINICAAF ni nde?","minister_in_opm"],
    ["Qui est la ministre auprès du Premier ministre ?","minister_in_opm"],
    ["Comment sont nommés les ministres ?","government_framework"],
    ["Minisiteri zahindutse gute mu 2026?","chronology"],
    ["Who are Rwanda's ministers?","list"],
  ];
  for (const [query,expected] of cases) {
    assert.equal(isMinistriesKnowledgeQuery(query),true,query);
    assert.equal(resolveMinistriesSubtopic(query),expected,query);
    assert.equal(resolveKnowledgeTopic(query),"rwanda_ministries",query);
  }
});

test("MIFOTRA answer uses Julienne Uwacu as current minister and preserves Judith Uwizeye as historical", () => {
  const reply=getCuratedKnowledgeReply("rwanda_ministries","Minisitiri w'Abakozi ba Leta n'Umurimo ni nde?");
  assert.match(reply.answer,/Julienne Uwacu/);
  assert.match(reply.answer,/Judith Uwizeye/);
  assert.match(reply.answer,/uwahoze|Ubugororangingo/);
  assert.ok(reply.sources.some((source)=>source.url?.includes("mifotra.gov.rw")));
});

test("ministry count clearly distinguishes 19 named ministries from the separate OPM ministerial office", () => {
  const reply=getMinistriesKnowledgeReply("count","U Rwanda rufite minisiteri zingahe?");
  assert.match(reply.answer,/19/);
  assert.match(reply.answer,/20/);
  assert.match(reply.answer,/Minisitiri mu Biro bya Minisitiri w’Intebe/);
});

test("Minister of State count is distinct from ministry count in all three languages", () => {
  for (const [query,langPattern] of [
    ["Abanyamabanga ba Leta ni bangahe?",/imyanya 12/],
    ["How many Ministers of State are there?",/12 Minister of State positions/],
    ["Combien de ministres d’État y a-t-il ?",/12 postes de ministre d’État/],
  ] as Array<[string,RegExp]>) {
    const subtopic=resolveMinistriesSubtopic(query);
    assert.equal(subtopic,"state_count",query);
    assert.match(getMinistriesKnowledgeReply("state_count",query).answer,langPattern);
  }
});

test("the Cabinet data contains 19 ministry records and 12 Ministers of State", () => {
  const reply=getMinistriesKnowledgeReply("list","Who are Rwanda's ministers?");
  assert.match(reply.answer,/Yusuf Murangwa/);
  assert.match(reply.answer,/Julienne Uwacu/);
  assert.match(reply.answer,/Paula Ingabire/);
  const states=getMinistriesKnowledgeReply("state_ministers","Abanyamabanga ba Leta ni bande?");
  assert.match(states.answer,/Godfrey Kabera/);
  assert.match(states.answer,/Claudette Irere/);
  assert.match(states.answer,/Sandrine Umutoni/);
  assert.match(states.answer,/12/);
});

test("specific ministry explanations include minister, mandate, State Ministers and sources", () => {
  const rw=getMinistriesKnowledgeReply("ministry:minaloc","Minisiteri y'Ubutegetsi bw'Igihugu ishinzwe iki?");
  const en=getMinistriesKnowledgeReply("ministry:mineduc","What does the Ministry of Education do?");
  const fr=getMinistriesKnowledgeReply("ministry:moh","Quel est le rôle du ministère de la Santé ?");
  assert.match(rw.answer,/Dominique Habimana/);
  assert.match(rw.answer,/imiyoborere myiza/);
  assert.match(en.answer,/Joseph Nsengimana/);
  assert.match(en.answer,/quality education/);
  assert.match(fr.answer,/Dr. Sabin Nsanzimana/);
  assert.match(fr.answer,/services de santé/);
  for (const item of [rw,en,fr]) {
    assert.ok(item.sources.some((source)=>source.url==="https://www.gov.rw/cabinet"));
    assert.ok(item.suggestions.length>=3);
  }
});

test("Parliament is not misclassified as a ministries topic, and ordinary Kigali lists remain geography questions", () => {
  assert.equal(isMinistriesKnowledgeQuery("Inteko Ishinga Amategeko igizwe n'imitwe ingahe?"),false);
  assert.equal(resolveMinistriesSubtopic("Who are the Members of Parliament?"),null);
  assert.equal(resolveMinistriesSubtopic("List all sectors in Kigali City."),null);
  assert.equal(resolveKnowledgeTopic("List all sectors in Kigali City."),"kigali");
});

test("all ministry response languages are distinct and disclose the dated source snapshot", () => {
  const rw=getMinistriesKnowledgeReply("overview","Minisiteri ni iki?");
  const en=getMinistriesKnowledgeReply("overview","What is a ministry?");
  const fr=getMinistriesKnowledgeReply("overview","Qu'est-ce qu'un ministère ?");
  assert.notEqual(rw.answer,en.answer);
  assert.notEqual(en.answer,fr.answer);
  assert.match(rw.confidenceLabel,/5 Ukuboza 2026/);
  assert.match(en.confidenceLabel,/5 December 2026/);
  assert.match(fr.confidenceLabel,/5 décembre 2026/);
});

test("constitutional answers use the 2023 amended Constitution and cite the official source", () => {
  const rw=getMinistriesKnowledgeReply("government_framework","Itegeko Nshinga risobanura rite ishyirwaho rya Guverinoma?");
  const en=getMinistriesKnowledgeReply("government_framework","How are ministers appointed in Rwanda?");
  const fr=getMinistriesKnowledgeReply("government_framework","Comment sont nommés les ministres ?");
  assert.match(rw.answer,/Ingingo ya 116/);
  assert.match(rw.answer,/Ingingo ya 120/);
  assert.match(rw.answer,/Ingingo ya 122/);
  assert.match(en.answer,/Article 116/);
  assert.match(en.answer,/Article 120/);
  assert.match(en.answer,/collective responsibility/);
  assert.match(fr.answer,/Article 116/);
  for(const item of [rw,en,fr]) assert.ok(item.sources.some((source)=>source.url?.includes("The_Constitution_of_the_Republic_of_Rwanda.pdf")));
});

test("dated ministry chronology identifies the June 2026 change and the MIFOTRA replacement", () => {
  const reply=getMinistriesKnowledgeReply("chronology","Minisiteri zahindutse gute mu 2026?");
  assert.match(reply.answer,/2026-06-10/);
  assert.match(reply.answer,/2026-10-27/);
  assert.match(reply.answer,/Julienne Uwacu/);
  assert.ok(reply.sources.some((source)=>source.url?.includes("newtimes.co.rw")));
  assert.ok(reply.sources.some((source)=>source.url?.includes("mifotra.gov.rw")));
});

test("Iwacu AI distinguishes Ministers of State from Permanent Secretaries in all three languages", () => {
  const rw=getMinistriesKnowledgeReply("government_roles","Itandukaniro hagati y'Umunyamabanga wa Leta n'Umunyamabanga Uhoraho ni irihe?");
  const en=getMinistriesKnowledgeReply("government_roles","What is a Permanent Secretary in a ministry?");
  const fr=getMinistriesKnowledgeReply("government_roles","Quelle est la différence entre un ministre d’État et un secrétaire permanent ?");
  assert.match(rw.answer,/Umunyamabanga wa Leta/);
  assert.match(rw.answer,/Umunyamabanga Uhoraho/);
  assert.match(en.answer,/Permanent Secretary/);
  assert.match(en.answer,/Minister of State/);
  assert.match(fr.answer,/secrétaire permanent/);
  assert.match(fr.answer,/secrétaire d’État/);
  for(const item of [rw,en,fr]) assert.ok(item.sources.some((source)=>source.label.includes("Articles 112 and 115–122")));
});

test("RDB and RGB are distinguished from ministries and their rank claim is caveated", () => {
  const reply=getMinistriesKnowledgeReply("other_institutions","What are RDB and RGB?");
  assert.match(reply.answer,/Rwanda Development Board/);
  assert.match(reply.answer,/Rwanda Governance Board/);
  assert.match(reply.answer,/not been independently verified|separate legal instrument|ntiragenzuwe/);
  assert.ok(reply.sources.some((source)=>source.label.includes("Comprehensive Reference Guide")));
});
