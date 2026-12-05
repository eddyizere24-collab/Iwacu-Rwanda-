import assert from "node:assert/strict";
import test from "node:test";
import { getMinistriesKnowledgeReply, isMinistriesKnowledgeQuery, resolveMinistriesSubtopic } from "./ministries-knowledge";
import { getCuratedKnowledgeReply, resolveKnowledgeTopic } from "./knowledge";

test("ministry and Cabinet questions are routed to the Phase 1 knowledge module in rw/en/fr", () => {
  const cases: Array<[string,string]> = [
    ["U Rwanda rufite minisiteri zingahe?","count"],
    ["Who is the Minister of Public Service and Labour?","ministry:mifotra"],
    ["Qui est le ministre de la Santé ?","ministry:moh"],
    ["Minisiteri y'Ubutegetsi bw'Igihugu ishinzwe iki?","ministry:minaloc"],
    ["Who is the Prime Minister of Rwanda?","prime_minister"],
    ["Umunyamabanga wa Leta ushinzwe Uburezi ni nde?","state:mineduc"],
    ["Qui sont les ministres d’État du Rwanda ?","state_ministers"],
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

test("Parliament is not misclassified as a ministries topic", () => {
  assert.equal(isMinistriesKnowledgeQuery("Inteko Ishinga Amategeko igizwe n'imitwe ingahe?"),false);
  assert.equal(resolveMinistriesSubtopic("Who are the Members of Parliament?"),null);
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
