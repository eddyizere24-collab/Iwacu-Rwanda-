import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { registerVillage, listVillages } from "../service/villages";
import { freshWorld, makeCtx, C110101, S1101 } from "./helpers";

describe("registerVillage (section 6 'Aho nyobora', acceptance criteria section 16)", () => {
  test("a cell office registers a village in at most one step", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akagari", C110101);
    const result = await registerVillage(ctx, C110101, "Umudugudu Mushya");
    assert.equal(result.ok, true);

    const list = await listVillages(ctx, C110101);
    assert.equal(list.ok, true);
    if (list.ok) assert.equal(list.data.length, 1);
  });

  test("a higher office (its own sector) may also register a village there, per the general scope rule", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const result = await registerVillage(ctx, C110101, "Umudugudu Mushya");
    assert.equal(result.ok, true);
  });

  test("registering the same village name twice in the same cell is rejected", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akagari", C110101);
    await registerVillage(ctx, C110101, "Umudugudu Mushya");
    const duplicate = await registerVillage(ctx, C110101, "Umudugudu Mushya");
    assert.equal(duplicate.ok, false);
  });

  test("an office outside the cell's scope cannot register a village there", async () => {
    const world = freshWorld();
    const otherDistrictCtx = makeCtx(world, "akarere", "RW-P1-D12");
    const result = await registerVillage(otherDistrictCtx, C110101, "Umudugudu Mushya");
    assert.equal(result.ok, false);
  });
});
