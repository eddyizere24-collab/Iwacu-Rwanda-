/**
 * src/leaders/fixtures/places.ts
 *
 * A small, CLEARLY FICTIONAL place tree used for development and all
 * tests (section 11): 1 country, 2 districts ("Akarere ka Ikizamini 1/2"),
 * 3 sectors each, 3 cells each, 4 villages each — using the real place
 * code format RW-P<province>-D<district>-S<sector>-C<cell>-V<village>.
 *
 * Real place data is never invented here beyond this fixture tree, and
 * the real PlaceProvider (the integrator's) replaces this one entirely.
 */
import type { Place, PlaceProvider } from "../adapters";
import { COUNTRY_PLACE_CODE as COUNTRY_CODE } from "../constants";

function buildTree(): Place[] {
  const places: Place[] = [];

  places.push({
    code: COUNTRY_CODE,
    level: "country",
    nameRw: "Rwanda (Ikizamini)",
    nameEn: "Rwanda (Test)",
    parentCode: null,
  });

  for (let d = 1; d <= 2; d++) {
    const districtNum = 10 + d; // D11, D12
    const districtCode = `${COUNTRY_CODE}-P1-D${districtNum}`;
    places.push({
      code: districtCode,
      level: "district",
      nameRw: `Akarere ka Ikizamini ${d}`,
      nameEn: `Test District ${d}`,
      parentCode: COUNTRY_CODE,
    });

    for (let s = 1; s <= 3; s++) {
      const sectorCode = `${districtCode}-S${districtNum}0${s}`;
      places.push({
        code: sectorCode,
        level: "sector",
        nameRw: `Umurenge wa Ikizamini ${s}`,
        nameEn: `Test Sector ${s}`,
        parentCode: districtCode,
      });

      for (let c = 1; c <= 3; c++) {
        const cellCode = `${sectorCode}-C${districtNum}0${s}0${c}`;
        places.push({
          code: cellCode,
          level: "cell",
          nameRw: `Akagari ka Ikizamini ${c}`,
          nameEn: `Test Cell ${c}`,
          parentCode: sectorCode,
        });

        for (let v = 1; v <= 4; v++) {
          const villageCode = `${cellCode}-V${districtNum}0${s}0${c}0${v}`;
          places.push({
            code: villageCode,
            level: "village",
            nameRw: `Umudugudu wa Ikizamini ${v}`,
            nameEn: `Test Village ${v}`,
            parentCode: cellCode,
          });
        }
      }
    }
  }

  return places;
}

export const FIXTURE_PLACES: Place[] = buildTree();

function norm(s: string): string {
  return s.toLowerCase().normalize("NFKD");
}

export class FixturePlaceProvider implements PlaceProvider {
  private byCode = new Map<string, Place>();

  constructor(places: Place[] = FIXTURE_PLACES) {
    for (const p of places) this.byCode.set(p.code, p);
  }

  async getPlace(code: string): Promise<Place | null> {
    return this.byCode.get(code) ?? null;
  }

  async listChildren(parentCode: string): Promise<Place[]> {
    const parentIsCountry = parentCode === COUNTRY_CODE;
    const out: Place[] = [];
    for (const p of this.byCode.values()) {
      if (p.parentCode === parentCode) out.push(p);
    }
    out.sort((a, b) => a.code.localeCompare(b.code));
    // For the country, listChildren returns the districts directly
    // (provinces are not an admin tier in this workspace — section 2).
    if (parentIsCountry) return out;
    return out;
  }

  async getAncestors(code: string): Promise<Place[]> {
    const chain: Place[] = [];
    let current = this.byCode.get(code) ?? null;
    while (current && current.parentCode) {
      const parent = this.byCode.get(current.parentCode) ?? null;
      if (!parent) break;
      chain.unshift(parent);
      current = parent;
    }
    return chain;
  }

  async search(query: string, withinCode: string, limit = 20): Promise<Place[]> {
    const q = norm(query.trim());
    if (!q) return [];
    const within = this.byCode.get(withinCode);
    const results: Place[] = [];
    for (const p of this.byCode.values()) {
      if (within && !isSelfOrDescendant(within.code, p.code)) continue;
      if (norm(p.nameRw).includes(q) || (p.nameEn && norm(p.nameEn).includes(q))) {
        results.push(p);
        if (results.length >= limit) break;
      }
    }
    return results;
  }
}

/** True if `code` is `ancestorCode` itself or one of its descendants, by code-prefix (scope.ts owns the canonical rule). */
function isSelfOrDescendant(ancestorCode: string, code: string): boolean {
  return code === ancestorCode || code.startsWith(`${ancestorCode}-`);
}
