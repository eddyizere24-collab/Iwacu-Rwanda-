import { test } from "node:test";
import assert from "node:assert/strict";
import { NisrPlaceProvider } from "../places/nisrPlaces";
import { canAct, canIssueKeyFor } from "../scope";

const provider = new NisrPlaceProvider();

test("real tree has the official counts and no province tier", async () => {
  const districts = await provider.listChildren("RW");
  assert.equal(districts.length, 30);
  assert.ok(districts.every((p) => p.level === "district" && p.parentCode === "RW"));
  let sectors = 0;
  let cells = 0;
  let villages = 0;
  for (const d of districts) {
    for (const s of await provider.listChildren(d.code)) {
      sectors += 1;
      for (const c of await provider.listChildren(s.code)) {
        cells += 1;
        villages += (await provider.listChildren(c.code)).length;
      }
    }
  }
  assert.deepEqual([sectors, cells, villages], [416, 2148, 14823]);
});

test("ancestors run country first and skip provinces", async () => {
  const village = await provider.getPlace("RW-P1-D11-S1101-C110101-V11010101");
  assert.equal(village?.level, "village");
  const chain = await provider.getAncestors("RW-P1-D11-S1101-C110101-V11010101");
  assert.deepEqual(chain.map((p) => p.code), ["RW", "RW-P1-D11", "RW-P1-D11-S1101", "RW-P1-D11-S1101-C110101"]);
});

test("scope rule and key chain work on real codes", async () => {
  const district = { level: "akarere" as const, placeCode: "RW-P1-D11" };
  assert.ok(canAct(district, "RW-P1-D11-S1101-C110101-V11010101"));
  assert.ok(!canAct(district, "RW-P1-D12-S1201"));
  assert.ok(canIssueKeyFor({ level: "igihugu", placeCode: "RW" }, { level: "akarere", placeCode: "RW-P1-D11", parentPlaceCode: "RW" }));
});

test("search finds places inside a scope only", async () => {
  const all = await provider.search("gitega", "RW", 5);
  assert.ok(all.some((p) => p.nameRw === "Gitega"));
  const inGasabo = await provider.search("gitega", "RW-P1-D12", 5);
  assert.ok(inGasabo.every((p) => p.code.startsWith("RW-P1-D12-")));
  assert.deepEqual(await provider.search("   ", "RW"), []);
});

test("provinces are a browsing step: 5 of them, each listing its own districts, together all 30", async () => {
  const provinces = await provider.listProvinces();
  assert.equal(provinces.length, 5);
  assert.equal(provinces[0]!.nameRw, "Umujyi wa Kigali");
  let total = 0;
  for (const province of provinces) {
    const districts = await provider.listChildren(province.code);
    assert.ok(districts.length > 0);
    assert.ok(districts.every((d) => d.level === "district" && d.code.startsWith(`${province.code}-`)));
    total += districts.length;
  }
  assert.equal(total, 30);
  const kigali = await provider.listChildren("RW-P1");
  assert.deepEqual(kigali.map((d) => d.nameRw).sort(), ["Gasabo", "Kicukiro", "Nyarugenge"]);
});
