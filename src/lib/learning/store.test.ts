import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { LEARNING_SQL, learningQuery } from "./store";

const env = { NEON_ICYIZERE_DATABASE_URL: "postgresql://u:p@ep-x.eu-central-1.aws.neon.tech/db" };
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

describe("learning storage outside the main database", () => {
  it("sends the query and its parameters to the Neon host only", async () => {
    let url = "";
    let sent: unknown;
    globalThis.fetch = (async (input: string, init: RequestInit) => {
      url = String(input);
      sent = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ rows: [{ r: true }] }));
    }) as typeof fetch;
    assert.deepEqual(await learningQuery(LEARNING_SQL.contribute, ["rw", "ikibazo", "a"], env), { ok: true, value: true });
    assert.equal(url, "https://ep-x.eu-central-1.aws.neon.tech/sql");
    assert.deepEqual(sent, { query: LEARNING_SQL.contribute, params: ["rw", "ikibazo", "a"] });
  });

  it("fails closed when not configured, pointed elsewhere, or refused", async () => {
    globalThis.fetch = (async () => new Response("no", { status: 500 })) as typeof fetch;
    assert.deepEqual(await learningQuery("x", [], {}), { ok: false });
    assert.deepEqual(await learningQuery("x", [], { NEON_ICYIZERE_DATABASE_URL: "postgresql://u:p@evil.example.com/db" }), { ok: false });
    assert.deepEqual(await learningQuery("x", [], env), { ok: false });
  });
});
