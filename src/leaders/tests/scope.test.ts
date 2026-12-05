import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { canAct, canIssueKeyFor, canMessage, canBroadcastTo, isSelfOrDescendant } from "../scope";

// Fixture-shaped codes, matching fixtures/places.ts exactly.
const RW = "RW";
const D11 = "RW-P1-D11";
const D12 = "RW-P1-D12";
const S1101 = "RW-P1-D11-S1101";
const S1102 = "RW-P1-D11-S1102";
const S1201 = "RW-P1-D12-S1201";
const C110101 = "RW-P1-D11-S1101-C110101";
const C110102 = "RW-P1-D11-S1101-C110102";
const C120101 = "RW-P1-D12-S1201-C120101";
const V11010101 = "RW-P1-D11-S1101-C110101-V11010101";

describe("isSelfOrDescendant", () => {
  test("a place is its own descendant", () => {
    assert.equal(isSelfOrDescendant(D11, D11), true);
  });
  test("a child matches its parent's prefix", () => {
    assert.equal(isSelfOrDescendant(D11, S1101), true);
    assert.equal(isSelfOrDescendant(D11, C110101), true);
    assert.equal(isSelfOrDescendant(D11, V11010101), true);
  });
  test("a sibling does not match", () => {
    assert.equal(isSelfOrDescendant(D11, D12), false);
    assert.equal(isSelfOrDescendant(S1101, S1102), false);
  });
  test("a code that merely starts with the same characters (no separator) is not a descendant", () => {
    // RW-P1-D1 is a prefix of RW-P1-D11 as a STRING, but not as a place-code descendant.
    assert.equal(isSelfOrDescendant("RW-P1-D1", D11), false);
  });
});

describe("canAct — section 5 'May manage' column", () => {
  test("igihugu manages everything", () => {
    const session = { level: "igihugu" as const, placeCode: RW };
    assert.equal(canAct(session, D11), true);
    assert.equal(canAct(session, S1101), true);
    assert.equal(canAct(session, C110101), true);
    assert.equal(canAct(session, V11010101), true);
    assert.equal(canAct(session, D12), true);
  });

  test("akarere manages its own district and below, not other districts", () => {
    const session = { level: "akarere" as const, placeCode: D11 };
    assert.equal(canAct(session, D11), true);
    assert.equal(canAct(session, S1101), true);
    assert.equal(canAct(session, C110101), true);
    assert.equal(canAct(session, V11010101), true);
    assert.equal(canAct(session, D12), false);
    assert.equal(canAct(session, S1201), false);
    assert.equal(canAct(session, RW), false);
  });

  test("umurenge manages its own sector and below, not sibling sectors or the district", () => {
    const session = { level: "umurenge" as const, placeCode: S1101 };
    assert.equal(canAct(session, S1101), true);
    assert.equal(canAct(session, C110101), true);
    assert.equal(canAct(session, V11010101), true);
    assert.equal(canAct(session, S1102), false);
    assert.equal(canAct(session, D11), false);
  });

  test("akagari manages its own cell and below (villages), not sibling cells or the sector", () => {
    const session = { level: "akagari" as const, placeCode: C110101 };
    assert.equal(canAct(session, C110101), true);
    assert.equal(canAct(session, V11010101), true);
    assert.equal(canAct(session, C110102), false);
    assert.equal(canAct(session, S1101), false);
  });
});

describe("canIssueKeyFor — section 4/5 'May issue keys for'", () => {
  test("igihugu issues keys for districts (direct children) only", () => {
    const session = { level: "igihugu" as const, placeCode: RW };
    assert.equal(canIssueKeyFor(session, { level: "akarere", placeCode: D11, parentPlaceCode: RW }), true);
    // not a grandchild (sector), even within scope
    assert.equal(canIssueKeyFor(session, { level: "umurenge", placeCode: S1101, parentPlaceCode: D11 }), false);
  });

  test("akarere issues keys for its own sectors only, not another district's sectors", () => {
    const session = { level: "akarere" as const, placeCode: D11 };
    assert.equal(canIssueKeyFor(session, { level: "umurenge", placeCode: S1101, parentPlaceCode: D11 }), true);
    assert.equal(canIssueKeyFor(session, { level: "umurenge", placeCode: S1201, parentPlaceCode: D12 }), false);
    // not a cell (grandchild), even its own
    assert.equal(canIssueKeyFor(session, { level: "akagari", placeCode: C110101, parentPlaceCode: S1101 }), false);
  });

  test("umurenge issues keys for its own cells only", () => {
    const session = { level: "umurenge" as const, placeCode: S1101 };
    assert.equal(canIssueKeyFor(session, { level: "akagari", placeCode: C110101, parentPlaceCode: S1101 }), true);
    assert.equal(canIssueKeyFor(session, { level: "akagari", placeCode: C120101, parentPlaceCode: S1201 }), false);
  });

  test("akagari issues no keys at all (villages never log in)", () => {
    const session = { level: "akagari" as const, placeCode: C110101 };
    // There is no OfficeLevel below akagari to construct a target with, so this
    // asserts nextOfficeLevel-driven rejection regardless of the (impossible) target.
    assert.equal(
      canIssueKeyFor(session, { level: "akagari", placeCode: "whatever", parentPlaceCode: C110101 }),
      false,
    );
  });
});

describe("canMessage — section 5 'May message'", () => {
  test("igihugu may message any office", () => {
    const session = { level: "igihugu" as const, placeCode: RW };
    assert.equal(canMessage(session, null, { placeCode: D11 }), true);
    assert.equal(canMessage(session, null, { placeCode: S1101 }), true);
    assert.equal(canMessage(session, null, { placeCode: C110101 }), true);
    assert.equal(canMessage(session, null, { placeCode: D12 }), true);
  });

  test("akarere may message national, its own sectors, and its own cells — not another district's offices", () => {
    const session = { level: "akarere" as const, placeCode: D11 };
    const parent = RW; // district's parent place is the country, directly (section 2)
    assert.equal(canMessage(session, parent, { placeCode: RW }), true); // national
    assert.equal(canMessage(session, parent, { placeCode: S1101 }), true); // own sector
    assert.equal(canMessage(session, parent, { placeCode: C110101 }), true); // own cell
    assert.equal(canMessage(session, parent, { placeCode: S1201 }), false); // another district's sector
    assert.equal(canMessage(session, parent, { placeCode: D12 }), false); // another district
  });

  test("umurenge may message its district and its own cells — not sibling sectors", () => {
    const session = { level: "umurenge" as const, placeCode: S1101 };
    const parent = D11;
    assert.equal(canMessage(session, parent, { placeCode: D11 }), true);
    assert.equal(canMessage(session, parent, { placeCode: C110101 }), true);
    assert.equal(canMessage(session, parent, { placeCode: S1102 }), false);
  });

  test("akagari may message only its sector", () => {
    const session = { level: "akagari" as const, placeCode: C110101 };
    const parent = S1101;
    assert.equal(canMessage(session, parent, { placeCode: S1101 }), true);
    assert.equal(canMessage(session, parent, { placeCode: C110102 }), false);
    assert.equal(canMessage(session, parent, { placeCode: D11 }), false);
  });

  test("an office may never message itself", () => {
    const session = { level: "umurenge" as const, placeCode: S1101 };
    assert.equal(canMessage(session, D11, { placeCode: S1101 }), false);
  });
});

describe("canBroadcastTo — section 7, direct children only", () => {
  test("a district may broadcast to its sectors, not its cells (two levels down)", () => {
    const session = { level: "akarere" as const, placeCode: D11 };
    assert.equal(canBroadcastTo(session, { parentPlaceCode: D11 }), true); // a sector
    assert.equal(canBroadcastTo(session, { parentPlaceCode: S1101 }), false); // a cell (grandchild)
  });
});
