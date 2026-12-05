import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { isValidKeyFormat, generateRandomKey, verifyEntryKey } from "../keys";
import { viewKey, resetKey } from "../service/keysService";
import { freshWorld, makeCtx, seedNationalKey, D11, D12, S1101, S1201, C110101 } from "./helpers";

describe("key format", () => {
  test("accepts exactly 6 digits", () => {
    assert.equal(isValidKeyFormat("000000"), true);
    assert.equal(isValidKeyFormat("123456"), true);
  });
  test("rejects anything else", () => {
    assert.equal(isValidKeyFormat("12345"), false);
    assert.equal(isValidKeyFormat("1234567"), false);
    assert.equal(isValidKeyFormat("12a456"), false);
    assert.equal(isValidKeyFormat(""), false);
  });
  test("generateRandomKey always produces a valid 6-digit key", () => {
    for (let i = 0; i < 50; i++) {
      assert.equal(isValidKeyFormat(generateRandomKey()), true);
    }
  });
});

describe("verifyEntryKey", () => {
  test("rejects a well-formed key when no key is stored yet", async () => {
    const world = freshWorld();
    assert.equal(await verifyEntryKey(world.repos.keys, "akarere", D11, "123456"), false);
  });
  test("accepts the exact stored key and rejects any other", async () => {
    const world = freshWorld();
    await world.repos.keys.upsert("akarere", D11, "483920", "igihugu");
    assert.equal(await verifyEntryKey(world.repos.keys, "akarere", D11, "483920"), true);
    assert.equal(await verifyEntryKey(world.repos.keys, "akarere", D11, "000000"), false);
  });
  test("rejects malformed input before ever touching storage", async () => {
    const world = freshWorld();
    await world.repos.keys.upsert("akarere", D11, "483920", "igihugu");
    assert.equal(await verifyEntryKey(world.repos.keys, "akarere", D11, "abcdef"), false);
  });
});

describe("the full key-issuing chain (section 4)", () => {
  test("national -> district -> sector -> cell, each level issuing the next", async () => {
    const world = freshWorld();
    await seedNationalKey(world, "000000");

    // National resets (issues) a key for district D11.
    const nationalCtx = makeCtx(world, "igihugu", "RW");
    const districtKeyResult = await resetKey(nationalCtx, D11);
    assert.equal(districtKeyResult.ok, true);
    const districtKey = districtKeyResult.ok ? districtKeyResult.data : null;
    assert.match(districtKey!, /^[0-9]{6}$/);

    // District D11 logs in (conceptually — we just verify the key directly here).
    assert.equal(await verifyEntryKey(world.repos.keys, "akarere", D11, districtKey!), true);

    // District D11 issues a key for its own sector S1101, but NOT for D12's sector S1201.
    const districtCtx = makeCtx(world, "akarere", D11);
    const sectorKeyResult = await resetKey(districtCtx, S1101);
    assert.equal(sectorKeyResult.ok, true);
    const sectorKey = sectorKeyResult.ok ? sectorKeyResult.data : null;

    const sectorKeyForOtherDistrict = await resetKey(districtCtx, S1201);
    assert.equal(sectorKeyForOtherDistrict.ok, false);

    // Sector S1101 issues a key for its own cell C110101.
    const sectorCtx = makeCtx(world, "umurenge", S1101);
    assert.equal(await verifyEntryKey(world.repos.keys, "umurenge", S1101, sectorKey!), true);
    const cellKeyResult = await resetKey(sectorCtx, C110101);
    assert.equal(cellKeyResult.ok, true);
    const cellKey = cellKeyResult.ok ? cellKeyResult.data : null;
    assert.equal(await verifyEntryKey(world.repos.keys, "akagari", C110101, cellKey!), true);

    // Cell C110101 cannot issue any key at all (section 4: "Cell offices issue no keys").
    const cellCtx = makeCtx(world, "akagari", C110101);
    const anyAttempt = await resetKey(cellCtx, D12);
    assert.equal(anyAttempt.ok, false);
  });

  test("resetting a key changes it — the old key stops working", async () => {
    const world = freshWorld();
    await world.repos.keys.upsert("akarere", D11, "111111", "igihugu");
    const nationalCtx = makeCtx(world, "igihugu", "RW");
    const result = await resetKey(nationalCtx, D11);
    assert.equal(result.ok, true);
    const newKey = result.ok ? result.data : null;
    assert.notEqual(newKey, "111111");
    assert.equal(await verifyEntryKey(world.repos.keys, "akarere", D11, "111111"), false);
    assert.equal(await verifyEntryKey(world.repos.keys, "akarere", D11, newKey!), true);
  });

  test("viewKey respects the general manage-scope rule, not just the issuing rule", async () => {
    const world = freshWorld();
    await world.repos.keys.upsert("umurenge", S1101, "222222", "akarere");
    // D11 (ancestor, two levels up) can still VIEW S1101's key, even though
    // only its direct parent issues/resets it.
    const districtCtx = makeCtx(world, "akarere", D11);
    const viewed = await viewKey(districtCtx, S1101);
    assert.equal(viewed.ok, true);
    assert.equal(viewed.ok && viewed.data, "222222");

    // D12 (a different district) cannot view it at all.
    const otherDistrictCtx = makeCtx(world, "akarere", D12);
    const forbidden = await viewKey(otherDistrictCtx, S1101);
    assert.equal(forbidden.ok, false);
  });
});
