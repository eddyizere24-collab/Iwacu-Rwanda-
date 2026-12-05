import assert from "node:assert/strict";
import { test } from "node:test";
import { getServiceReply, resolveServiceTopic } from "./services-knowledge";
import { GOV_INSTITUTIONS } from "../gov-institutions";

test("service questions resolve to reviewed topics", () => {
  assert.equal(resolveServiceTopic("Nishyura nte mituweli?"), "service_mituweli");
  assert.equal(resolveServiceTopic("How do I pay Mutuelle de Santé?"), "service_mituweli");
  assert.equal(resolveServiceTopic("Irembo ni iki kandi nyikoresha nte?"), "service_irembo");
  assert.equal(resolveServiceTopic("Wamfasha gusobanukirwa amategeko?"), "service_laws");
  assert.equal(resolveServiceTopic("Ninde uyobora aho ndi?"), null);
});

test("mituweli answer cites sources, quotes no amounts and says IWACU cannot take payments yet", () => {
  for (const language of ["rw", "en", "fr"] as const) {
    const reply = getServiceReply("service_mituweli", language);
    assert.ok(reply.sources.length >= 2);
    assert.ok(reply.sources.every((source) => source.url?.startsWith("https://")));
    assert.doesNotMatch(reply.answer, /\b\d{1,2}[ ,]?\d{3}\s?(?:Rwf|FRW|RWF)\b/i, "no premium amounts");
    assert.match(reply.answer, /\*909#/);
  }
  assert.match(getServiceReply("service_mituweli", "rw").answer, /biraza vuba/);
});

test("laws answer does not explain any law and says the service is not available yet", () => {
  const reply = getServiceReply("service_laws", "rw");
  assert.match(reply.answer, /ntiraboneka/);
  assert.equal(reply.sources.length, 0);
});

test("institution strip: every entry is a real https link with a name", () => {
  assert.ok(GOV_INSTITUTIONS.length >= 10);
  for (const item of GOV_INSTITUTIONS) {
    assert.ok(item.name.length > 1);
    assert.match(item.url, /^https:\/\/[a-z.]+\.rw\/?$/);
  }
});
