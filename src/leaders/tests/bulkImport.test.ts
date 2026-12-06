import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { splitRwandanName } from "../service/names";
import { parseBulkText, resolvePlace, bulkImportLeaders, BULK_MAX_ROWS } from "../service/bulkImport";
import { listLeaders } from "../service/leaders";
import { NisrPlaceProvider } from "../places/nisrPlaces";
import { createMemoryRepos } from "../repo/memory";
import type { ServiceContext } from "../service/context";
import type { OfficeLevel } from "../scope";

const provider = new NisrPlaceProvider();
function realCtx(level: OfficeLevel, placeCode: string): ServiceContext {
  return { session: { level, placeCode }, repos: createMemoryRepos(), placeProvider: provider };
}

describe("splitRwandanName", () => {
  test("family name first, given names after", () => {
    assert.deepEqual(splitRwandanName("Ufiteyezu Jean Damascene"), { firstName: "Jean Damascene", lastName: "Ufiteyezu" });
    assert.deepEqual(splitRwandanName("MUREBWAYIRE Alphonsine"), { firstName: "Alphonsine", lastName: "MUREBWAYIRE" });
  });
  test("family name last in capitals", () => {
    assert.deepEqual(splitRwandanName("Jérôme RUTABURINGOGA"), { firstName: "Jérôme", lastName: "RUTABURINGOGA" });
  });
  test("single word stays whole, empty stays empty", () => {
    assert.deepEqual(splitRwandanName("Kamali"), { firstName: "Kamali", lastName: "Kamali" });
    assert.deepEqual(splitRwandanName("  "), { firstName: "", lastName: "" });
  });
  test("Dr stays with the given names", () => {
    assert.equal(splitRwandanName("Dr Sylvère NAHAYO").firstName, "Dr Sylvère");
  });
});

describe("parseBulkText", () => {
  test("splits on ; | and tab, skips blanks and comments, keeps line numbers", () => {
    const rows = parseBulkText("# header\n\nA > B ; Name One ; 0788123456 ; a@b.rw\nC|Name Two\nD\tName Three\t+250788000111");
    assert.equal(rows.length, 3);
    assert.deepEqual(rows[0], { line: 3, place: "A > B", name: "Name One", phone: "0788123456", email: "a@b.rw" });
    assert.equal(rows[1]!.line, 4);
    assert.equal(rows[1]!.phone, null);
    assert.equal(rows[2]!.phone, "+250788000111");
  });
});

describe("resolvePlace", () => {
  test("by place code and by names from the office downward", async () => {
    const ctx = realCtx("igihugu", "RW");
    const byCode = await resolvePlace(ctx, "RW-P1-D11");
    assert.equal(byCode?.level, "district");
    const districts = await provider.listChildren("RW-P1");
    const district = districts[0]!;
    const sectors = await provider.listChildren(district.code);
    const byNames = await resolvePlace(ctx, `Umujyi wa Kigali > ${district.nameRw} > ${sectors[0]!.nameRw}`);
    assert.equal(byNames?.code, sectors[0]!.code);
  });
  test("unknown name returns null", async () => {
    assert.equal(await resolvePlace(realCtx("igihugu", "RW"), "Nowhere > Nothing"), null);
  });
});

describe("bulkImportLeaders", () => {
  test("creates district mayor and sector head, is idempotent, reports bad lines", async () => {
    const ctx = realCtx("igihugu", "RW");
    const sectors = await provider.listChildren("RW-P1-D11");
    const sector = sectors[0]!;
    const rows = parseBulkText(
      [
        `RW-P1-D11 ; Mukamana Jeanne ; 0788123456`,
        `${sector.code} ; Habimana Eric ; +250788999000`,
        `Nowhere ; Someone ; 0788000000`,
        `${sector.code} ; Bad Phone ; 123`,
      ].join("\n"),
    );
    const first = await bulkImportLeaders(ctx, rows);
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.data.created, 2);
    assert.equal(first.data.failed.length, 2);
    assert.deepEqual(first.data.failed.map((f) => f.line).sort(), [3, 4]);

    const again = await bulkImportLeaders(ctx, rows.slice(0, 2));
    assert.equal(again.ok, true);
    if (again.ok) {
      assert.equal(again.data.created, 0);
      assert.equal(again.data.skipped, 2);
    }
    const list = await listLeaders(ctx, {});
    assert.equal(list.ok, true);
    if (list.ok) assert.equal(list.data.length, 2);
  });

  test("a district session cannot import into another district", async () => {
    const ctx = realCtx("akarere", "RW-P1-D11");
    const result = await bulkImportLeaders(ctx, parseBulkText("RW-P1-D12 ; Other Person ; 0788123456"));
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.created, 0);
      assert.equal(result.data.failed.length, 1);
    }
  });

  test("rejects empty and oversized input", async () => {
    const ctx = realCtx("igihugu", "RW");
    assert.equal((await bulkImportLeaders(ctx, [])).ok, false);
    const many = Array.from({ length: BULK_MAX_ROWS + 1 }, (_, i) => ({ line: i + 1, place: "RW-P1-D11", name: "A B", phone: null, email: null }));
    assert.equal((await bulkImportLeaders(ctx, many)).ok, false);
  });
});
