import { test } from "node:test";
import assert from "node:assert/strict";
import { rw } from "../i18n/rw";
import { en } from "../i18n/en";

function keyPaths(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  const out: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    out.push(...keyPaths(value, prefix ? `${prefix}.${key}` : key));
  }
  return out;
}

function leafType(obj: unknown, path: string): string {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (const p of parts) {
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur;
}

test("rw and en dictionaries have exactly the same key paths", () => {
  const rwKeys = keyPaths(rw).sort();
  const enKeys = keyPaths(en).sort();
  assert.deepEqual(enKeys, rwKeys, "en.ts is missing or has extra keys compared to rw.ts");
});

test("every leaf value in both dictionaries is a non-empty string", () => {
  for (const path of keyPaths(rw)) {
    assert.equal(leafType(rw, path), "string", `rw.${path} should be a string`);
    assert.equal(leafType(en, path), "string", `en.${path} should be a string`);
  }
});

test("{placeholder} tokens match between rw and en for the same key", () => {
  function placeholders(text: string): string[] {
    return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
  }
  function get(obj: unknown, path: string): string {
    return path.split(".").reduce((cur: unknown, p) => (cur as Record<string, unknown>)[p], obj) as string;
  }
  for (const path of keyPaths(rw)) {
    const rwPlaceholders = placeholders(get(rw, path));
    const enPlaceholders = placeholders(get(en, path));
    assert.deepEqual(enPlaceholders, rwPlaceholders, `placeholder mismatch at ${path}`);
  }
});
