import assert from "node:assert/strict";
import testCase from "node:test";
import { createWarmGate, prewarmDatabases } from "./prewarm";

testCase("warm-up gate lets one run through per cool-down", () => {
  let t = 1_000_000;
  const gate = createWarmGate(20_000, () => t);
  assert.equal(gate.take(), true);
  assert.equal(gate.take(), false);
  t += 19_999;
  assert.equal(gate.take(), false);
  t += 2;
  assert.equal(gate.take(), true);
});

testCase("warm-up never throws and does nothing without configured databases", async () => {
  await prewarmDatabases({});
  await prewarmDatabases({ NEON_ICYIZERE_DATABASE_URL: "not a url" });
});
