import assert from "node:assert/strict";
import test from "node:test";
import {
  PRESIDENT_OFFICIAL_LINKS,
  PRESIDENT_SUBTOPICS,
  getPresidentKnowledgeReply,
  isPresidentKnowledgeQuery,
  presidentProfileSections,
  resolvePresidentSubtopic,
} from "./president-knowledge";
import { getCuratedKnowledgeReply, resolveKnowledgeTopic } from "./knowledge";

const cases: Array<[string, string, string]> = [
  ["who is, Kinyarwanda", "Perezida Kagame ni nde?", "profile"],
  ["who is, English", "Who is President Paul Kagame?", "profile"],
  ["family", "Mbwira ku muryango wa Perezida Kagame", "family"],
  ["born", "Paul Kagame yavukiye he?", "family"],
  ["struggle", "Perezida Kagame yagize uruhe ruhare mu rugamba rwo kubohora igihugu?", "struggle"],
  ["struggle English", "What was Paul Kagame's role in the RPF liberation struggle?", "struggle"],
  ["election", "Perezida Kagame yatsinze amatora yo mu 2024 ku ruhe rugero?", "presidency"],
  ["roles", "What African Union roles did President Kagame hold?", "roles"],
  ["phone", "Nimero ya telefone ya Perezida Kagame ni iyihe?", "contact"],
  ["social", "Imbuga nkoranyambaga z'umukuru w'igihugu", "contact"],
  ["French", "Qui est le président de la République du Rwanda ?", "profile"],
];

test("recognizes questions about the President and picks the right sub-topic", () => {
  for (const [name, query, expected] of cases) {
    assert.equal(resolvePresidentSubtopic(query), expected, name);
    assert.equal(resolveKnowledgeTopic(query), "president", name);
  }
});

test("does not capture questions about other people or places", () => {
  for (const query of [
    "Kagame Jean uyobora akagari ka Gisozi ni nde?",
    "Meya w'Akarere ka Gasabo ni nde?",
    "Ninde uyobora aho ndi?",
    "Perezida w'Inteko ni nde?",
    "Mpa nimero z'ubutabazi",
  ]) {
    assert.equal(isPresidentKnowledgeQuery(query), false, query);
    assert.notEqual(resolveKnowledgeTopic(query), "president", query);
  }
});

test("follow-ups stay in the President topic", () => {
  assert.equal(resolvePresidentSubtopic("umuryango we", "president"), "family");
  assert.equal(resolvePresidentSubtopic("imbuga ze", "president"), "contact");
  assert.equal(resolvePresidentSubtopic("mbwira byinshi", "president"), "profile");
  assert.equal(resolvePresidentSubtopic("umuryango we", null), null);
});

test("every sub-topic has a Kinyarwanda, English and French answer with sources", () => {
  for (const subtopic of PRESIDENT_SUBTOPICS) {
    for (const query of ["Perezida Kagame ni nde?", "Who is President Paul Kagame?", "Qui est le président de la République ?"]) {
      const reply = getPresidentKnowledgeReply(subtopic, query);
      assert.ok(reply.answer.length > 120, subtopic);
      assert.ok(reply.sources.length > 0, subtopic);
      assert.ok(reply.suggestions.length >= 3, subtopic);
    }
  }
  const rw = getPresidentKnowledgeReply("profile", "Perezida Kagame ni nde?").answer;
  const en = getPresidentKnowledgeReply("profile", "Who is President Paul Kagame?").answer;
  const fr = getPresidentKnowledgeReply("profile", "Qui est le président de la République ?").answer;
  assert.notEqual(rw, en);
  assert.notEqual(en, fr);
});

test("contact answer never invents a phone number or email and lists only official accounts", () => {
  for (const query of ["Nimero ya Perezida Kagame?", "What is President Kagame's phone number?", "Quel est le numéro du président Kagame ?"]) {
    const reply = getPresidentKnowledgeReply("contact", query);
    assert.doesNotMatch(reply.answer, /\+?250[\s\d]{6,}/);
    assert.doesNotMatch(reply.answer, /@[a-z0-9-]+\.[a-z]{2,}/i);
  }
  for (const link of PRESIDENT_OFFICIAL_LINKS) assert.match(link.url, /^https:\/\//);
  const handles = PRESIDENT_OFFICIAL_LINKS.map((link) => link.url).join(" ");
  assert.match(handles, /PaulKagame/);
  assert.match(handles, /paulkagame/);
});

test("curated knowledge returns the President answer with sources and a source-bound label", () => {
  const reply = getCuratedKnowledgeReply("president", "Perezida Kagame ni nde?");
  assert.equal(reply.topic, "president");
  assert.match(reply.answer, /1957/);
  assert.ok(reply.sources.some((source) => source.trust_tier === "official_government"));
  assert.match(reply.confidenceLabel, /03\/12\/2026/);
});

test("the President's page text covers profile, family, struggle and elections in all languages", () => {
  const sections = presidentProfileSections();
  assert.deepEqual(sections.map((section) => section.id), ["profile", "family", "struggle", "presidency"]);
  for (const section of sections) {
    for (const lang of ["rw", "en", "fr"] as const) {
      assert.ok(section.title[lang].length > 5);
      assert.ok(section.text[lang].length > 150);
    }
  }
  const election = sections.find((section) => section.id === "presidency")!.text.en;
  assert.match(election, /99\.18%/);
});
