import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { login } from "../service/auth";
import { verifySessionToken } from "../session";
import { freshWorld, seedNationalKey, D11 } from "./helpers";

const SECRET = "test-secret";

describe("login (section 4 entry flow)", () => {
  test("national logs in with no place step, using the seeded key", async () => {
    const world = freshWorld();
    await seedNationalKey(world, "000000");
    const result = await login(world.repos.keys, world.placeProvider, SECRET, {
      level: "igihugu",
      placeCode: "", // national has no place step — this is ignored
      key: "000000",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.level, "igihugu");
      assert.equal(result.data.placeCode, "RW");
      const payload = verifySessionToken(result.data.token, SECRET);
      assert.ok(payload);
      assert.equal(payload?.level, "igihugu");
      assert.equal(payload?.placeCode, "RW");
    }
  });

  test("wrong key is rejected with a generic message, not a technical one", async () => {
    const world = freshWorld();
    await seedNationalKey(world, "000000");
    const result = await login(world.repos.keys, world.placeProvider, SECRET, {
      level: "igihugu",
      placeCode: "",
      key: "999999",
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error.code, "wrong_key");
      assert.ok(result.error.messageRw.length > 0);
      assert.ok(result.error.messageEn.length > 0);
    }
  });

  test("a district logs in with a place step and its own key", async () => {
    const world = freshWorld();
    await world.repos.keys.upsert("akarere", D11, "654321", "igihugu");
    const result = await login(world.repos.keys, world.placeProvider, SECRET, {
      level: "akarere",
      placeCode: D11,
      key: "654321",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.placeCode, D11);
      const payload = verifySessionToken(result.data.token, SECRET);
      assert.equal(payload?.level, "akarere");
      assert.equal(payload?.placeCode, D11);
    }
  });

  test("a place that does not match the chosen level is rejected", async () => {
    const world = freshWorld();
    await world.repos.keys.upsert("akarere", D11, "654321", "igihugu");
    // D11 is a district, not a sector — choosing level "umurenge" with this place must fail.
    const result = await login(world.repos.keys, world.placeProvider, SECRET, {
      level: "umurenge",
      placeCode: D11,
      key: "654321",
    });
    assert.equal(result.ok, false);
  });

  test("an unknown place code is rejected", async () => {
    const world = freshWorld();
    const result = await login(world.repos.keys, world.placeProvider, SECRET, {
      level: "akarere",
      placeCode: "RW-NOT-A-REAL-PLACE",
      key: "000000",
    });
    assert.equal(result.ok, false);
  });

  test("a session token expires after its 12-hour lifetime", async () => {
    const world = freshWorld();
    await seedNationalKey(world, "000000");
    const result = await login(world.repos.keys, world.placeProvider, SECRET, {
      level: "igihugu",
      placeCode: "",
      key: "000000",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;

    // Re-verify using a payload we fabricate as "13 hours old" with the same
    // signature scheme, to confirm verifySessionToken enforces the TTL.
    const { createSessionToken } = await import("../session");
    const oldToken = createSessionToken(
      { level: "igihugu", placeCode: "RW", issuedAt: Date.now() - 13 * 60 * 60 * 1000 },
      SECRET,
    );
    assert.equal(verifySessionToken(oldToken, SECRET), null);
  });

  test("a token signed with a different secret is rejected", async () => {
    const world = freshWorld();
    await seedNationalKey(world, "000000");
    const result = await login(world.repos.keys, world.placeProvider, SECRET, {
      level: "igihugu",
      placeCode: "",
      key: "000000",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(verifySessionToken(result.data.token, "a-different-secret"), null);
    }
  });
});
