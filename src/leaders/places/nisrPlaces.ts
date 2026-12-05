/**
 * src/leaders/places/nisrPlaces.ts
 *
 * The real administrative place tree (country -> district -> sector -> cell -> village), served from the
 * module's own copy of the NISR index (nisr-index.json, 30 districts, 416 sectors, 2,148 cells, 14,823 villages).
 * No network and no database: the whole tree is read once per server instance, so lookups are instant and the
 * module needs nothing from the rest of the site to know where places are (it stays detachable).
 *
 * Provinces are not an administrative tier in this workspace: districts hang directly under the country "RW",
 * while every code keeps its real prefix ("RW-P1-D11-S1101"), so the prefix rule in scope.ts keeps working.
 */
import index from "./nisr-index.json";
import type { Place, PlaceProvider } from "../adapters";
import { COUNTRY_PLACE_CODE } from "../constants";

type Row = [string, string, string, string, string];

const LEVELS: Record<string, Place["level"] | undefined> = {
  district: "district",
  sector: "sector",
  cell: "cell",
  village: "village",
};
const LEVEL_ORDER: Record<Place["level"], number> = { country: 0, district: 1, sector: 2, cell: 3, village: 4 };

function normalise(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();
}

export interface ProvinceInfo {
  code: string;
  nameRw: string;
  nameEn?: string;
}

interface Entry {
  place: Place;
  searchText: string;
}

export class NisrPlaceProvider implements PlaceProvider {
  private readonly byCode = new Map<string, Entry>();
  private readonly children = new Map<string, Place[]>();
  private readonly ordered: Entry[] = [];
  /** Provinces are only a browsing step (not an office tier): the 5 provinces and the districts under each. */
  private readonly provinces: ProvinceInfo[] = [];
  private readonly districtsByProvince = new Map<string, Place[]>();

  constructor() {
    const country: Place = { code: COUNTRY_PLACE_CODE, level: "country", nameRw: "u Rwanda", nameEn: "Rwanda", parentCode: null };
    this.add(country);

    const provinceParent = new Map<string, string>();
    for (const row of (index as unknown as { rows: Row[] }).rows) {
      if (row[3] === "province") {
        provinceParent.set(row[0], row[4]);
        this.provinces.push({ code: row[0], nameRw: row[1], nameEn: row[2] && row[2] !== row[1] ? row[2] : undefined });
      }
    }
    for (const [code, nameRw, nameEn, level, parent] of (index as unknown as { rows: Row[] }).rows) {
      const placeLevel = LEVELS[level];
      if (!placeLevel) continue; // provinces are skipped
      const parentCode = placeLevel === "district" ? COUNTRY_PLACE_CODE : parent;
      const added: Place = { code, level: placeLevel, nameRw, nameEn: nameEn && nameEn !== nameRw ? nameEn : undefined, parentCode };
      this.add(added);
      if (placeLevel === "district" && provinceParent.has(parent)) {
        const inProvince = this.districtsByProvince.get(parent);
        if (inProvince) inProvince.push(added);
        else this.districtsByProvince.set(parent, [added]);
      }
    }
    for (const list of this.districtsByProvince.values()) list.sort((a, b) => a.nameRw.localeCompare(b.nameRw, "rw"));
    this.provinces.sort((a, b) => (a.code === b.code ? 0 : a.code < b.code ? -1 : 1));
    for (const list of this.children.values()) list.sort((a, b) => a.nameRw.localeCompare(b.nameRw, "rw") || a.code.localeCompare(b.code));
  }

  private add(place: Place): void {
    const entry: Entry = { place, searchText: normalise(`${place.nameRw} ${place.nameEn ?? ""}`) };
    this.byCode.set(place.code, entry);
    this.ordered.push(entry);
    if (place.parentCode) {
      const list = this.children.get(place.parentCode);
      if (list) list.push(place);
      else this.children.set(place.parentCode, [place]);
    }
  }

  async getPlace(code: string): Promise<Place | null> {
    return this.byCode.get(code)?.place ?? null;
  }

  async listProvinces(): Promise<ProvinceInfo[]> {
    return [...this.provinces];
  }

  async listChildren(parentCode: string): Promise<Place[]> {
    const inProvince = this.districtsByProvince.get(parentCode);
    if (inProvince) return [...inProvince];
    return [...(this.children.get(parentCode) ?? [])];
  }

  async getAncestors(code: string): Promise<Place[]> {
    const chain: Place[] = [];
    let current = this.byCode.get(code)?.place ?? null;
    while (current?.parentCode) {
      const parent = this.byCode.get(current.parentCode)?.place ?? null;
      if (!parent) break;
      chain.unshift(parent);
      current = parent;
    }
    return chain;
  }

  async search(query: string, withinCode: string, limit = 20): Promise<Place[]> {
    const q = normalise(query.trim());
    if (!q) return [];
    const within = this.byCode.get(withinCode)?.place ?? null;
    const scored: Array<{ place: Place; rank: number }> = [];
    for (const { place, searchText } of this.ordered) {
      if (within && place.code !== within.code && !place.code.startsWith(`${within.code}-`)) continue;
      const at = searchText.indexOf(q);
      if (at === -1) continue;
      const nameStart = normalise(place.nameRw).startsWith(q) ? 0 : 1;
      scored.push({ place, rank: nameStart * 10 + LEVEL_ORDER[place.level] });
    }
    scored.sort((a, b) => a.rank - b.rank || a.place.nameRw.localeCompare(b.place.nameRw, "rw"));
    return scored.slice(0, limit).map((s) => s.place);
  }
}
