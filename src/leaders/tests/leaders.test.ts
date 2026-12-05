import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  createLeader,
  replaceLeader,
  updateLeader,
  endLeaderTerm,
  getLeader,
  listLeaders,
  isPlausibleRwandanPhone,
} from "../service/leaders";
import { freshWorld, makeCtx, D11, S1101, D12 } from "./helpers";

describe("phone validation (loose, section 6)", () => {
  test("accepts common Rwandan formats", () => {
    assert.equal(isPlausibleRwandanPhone("0788123456"), true);
    assert.equal(isPlausibleRwandanPhone("078 812 3456"), true);
    assert.equal(isPlausibleRwandanPhone("788123456"), true);
  });
  test("rejects obviously wrong input", () => {
    assert.equal(isPlausibleRwandanPhone("12345"), false);
    assert.equal(isPlausibleRwandanPhone("not a phone"), false);
  });
});

describe("createLeader", () => {
  test("creates a leader at a place within scope, with a valid position", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const result = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
      phone: "078 000 0000",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.status, "active");
      assert.equal(result.data.level, "umurenge");
    }
  });

  test("rejects a place outside the caller's scope", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D12); // D12, not D11
    const result = await createLeader(ctx, {
      placeScopeCode: S1101, // belongs to D11
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.code, "forbidden");
  });

  test("rejects a position that doesn't match the place's level", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const result = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "mayor", // a district-level position
      firstName: "Aline",
      lastName: "Test",
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.code, "invalid_position");
  });

  test("rejects an implausible phone number", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const result = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
      phone: "123",
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.code, "invalid_phone");
  });

  test("one-active-holder-per-position: a second active leader for the same position is a conflict", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const first = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
    });
    assert.equal(first.ok, true);

    const second = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Jean",
      lastName: "Uwimana",
    });
    assert.equal(second.ok, false);
    if (!second.ok) {
      assert.equal(second.error.code, "position_conflict");
      assert.ok(second.error.existingLeaderId);
      assert.equal(second.error.existingLeaderId, first.ok ? first.data.id : undefined);
    }
  });

  test("a district can hold several leaders in different positions at once (mayor + deputies)", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D11);
    const mayor = await createLeader(ctx, {
      placeScopeCode: D11,
      positionCode: "mayor",
      firstName: "Jean",
      lastName: "Mayor",
    });
    const deputy = await createLeader(ctx, {
      placeScopeCode: D11,
      positionCode: "deputy_mayor_economic",
      firstName: "Marie",
      lastName: "Deputy",
    });
    assert.equal(mayor.ok, true);
    assert.equal(deputy.ok, true);

    const list = await listLeaders(ctx, { scopeCode: D11 });
    assert.equal(list.ok, true);
    if (list.ok) assert.equal(list.data.length, 2);
  });
});

describe("replaceLeader (section 6 conflict resolution: 'Rangiza manda umushyireho uyu')", () => {
  test("ends the old leader's term and creates the new one", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const first = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
    });
    assert.equal(first.ok, true);
    if (!first.ok) return;

    const replaced = await replaceLeader(ctx, first.data.id, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Jean",
      lastName: "Uwimana",
    });
    assert.equal(replaced.ok, true);

    const oldLeader = await getLeader(ctx, first.data.id);
    assert.equal(oldLeader.ok, true);
    if (oldLeader.ok) assert.equal(oldLeader.data.status, "ended");

    // listLeaders (active only, the default) now shows only the new leader.
    const activeList = await listLeaders(ctx, { scopeCode: S1101, levelFilter: "umurenge" });
    assert.equal(activeList.ok, true);
    if (activeList.ok) {
      assert.equal(activeList.data.length, 1);
      assert.equal(activeList.data[0]!.firstName, "Jean");
    }
  });
});

describe("updateLeader / endLeaderTerm", () => {
  test("updates fields and records are scoped the same as create", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const created = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const updated = await updateLeader(ctx, created.data.id, { phone: "078 111 2222" });
    assert.equal(updated.ok, true);
    if (updated.ok) assert.equal(updated.data.phone, "078 111 2222");

    const otherDistrictCtx = makeCtx(world, "akarere", D12);
    const forbiddenUpdate = await updateLeader(otherDistrictCtx, created.data.id, { phone: "078 000 0000" });
    assert.equal(forbiddenUpdate.ok, false);
  });

  test("ending a term is idempotent in effect (status becomes 'ended')", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const created = await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;
    const ended = await endLeaderTerm(ctx, created.data.id);
    assert.equal(ended.ok, true);
    if (ended.ok) assert.equal(ended.data.status, "ended");
  });
});
