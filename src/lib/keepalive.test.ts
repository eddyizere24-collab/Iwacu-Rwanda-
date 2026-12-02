import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { wakeDatabases } from "./keepalive";

const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://main.example",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-main",
  NEON_ICYIZERE_DATABASE_URL: "postgresql://u:p@ep-x.eu-central-1.aws.neon.tech/db",
};
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

describe("daily database wake", () => {
  it("makes a few read requests to every configured database and skips the rest", async () => {
    const urls: string[] = [];
    globalThis.fetch = (async (input: string) => { urls.push(String(input)); return new Response("[]"); }) as typeof fetch;
    assert.deepEqual(await wakeDatabases(env), { main: "ok", neon: "ok", spare: "not_configured" });
    assert.equal(urls.filter((u) => u === "https://main.example/rest/v1/places?select=id&limit=1").length, 3);
    assert.equal(urls.filter((u) => u === "https://ep-x.eu-central-1.aws.neon.tech/sql").length, 3);
    assert.equal(urls.length, 6);
  });

  it("includes the spare project once its public key is set", async () => {
    globalThis.fetch = (async () => new Response("[]")) as typeof fetch;
    const result = await wakeDatabases({ ...env, IWACU_SPARE_SUPABASE_URL: "https://spare.example", IWACU_SPARE_SUPABASE_ANON_KEY: "public-spare" });
    assert.equal(result.spare, "ok");
  });

  it("reports a database that refuses or cannot be reached without stopping the others", async () => {
    globalThis.fetch = (async (input: string) => {
      if (String(input).startsWith("https://main.example")) throw new Error("down");
      return new Response("[]");
    }) as typeof fetch;
    assert.deepEqual(await wakeDatabases(env), { main: "failed", neon: "ok", spare: "not_configured" });
  });
});
