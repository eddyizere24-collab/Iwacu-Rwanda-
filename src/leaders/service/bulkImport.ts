/**
 * src/leaders/service/bulkImport.ts
 * Fills in many leaders at once ("Injiza urutonde"): one line per leader,
 *   Place ; Full name ; Phone ; Email
 * where Place is a place code (RW-P1-D11-S1101) or the names from the office down, separated by ">"
 * ("Gasabo > Kinyinya > Gatsata"; a province name may be written first and is skipped over).
 * The position is the one for the place's level (mayor, sector/cell executive secretary, village leader).
 * Every row goes through the SAME createLeader rules as adding one person by hand (scope, phone check),
 * and a place that already has its leader is skipped, so running a list twice is safe.
 */
import { createLeader } from "./leaders";
import { splitRwandanName } from "./names";
import { ok, err, type ServiceContext, type ServiceResult } from "./context";
import type { Place } from "../adapters";

export interface BulkRow {
  place: string;
  name: string;
  phone?: string | null;
  email?: string | null;
}

export interface BulkFailure {
  line: number;
  reasonRw: string;
  reasonEn: string;
}

export interface BulkResult {
  created: number;
  skipped: number;
  failed: BulkFailure[];
}

export const BULK_MAX_ROWS = 500;

const POSITION_BY_PLACE_LEVEL: Partial<Record<Place["level"], string>> = {
  district: "mayor",
  sector: "sector_exec_secretary",
  cell: "cell_exec_secretary",
  village: "village_leader",
};

function norm(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** "a ; b ; c ; d" (or "|" or tab separated) -> rows. Blank lines and lines starting with # are ignored. */
export function parseBulkText(text: string): Array<BulkRow & { line: number }> {
  const rows: Array<BulkRow & { line: number }> = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const parts = line.split(/\s*[;|\t]\s*/).map((p) => p.trim());
    rows.push({ line: index + 1, place: parts[0] ?? "", name: parts[1] ?? "", phone: parts[2] || null, email: parts[3] || null });
  });
  return rows;
}

/** Walks the place names downward from the office; returns null when a name is not found. */
export async function resolvePlace(ctx: ServiceContext, text: string): Promise<Place | null> {
  const wanted = text.trim();
  if (/^RW(-|$)/i.test(wanted)) return ctx.placeProvider.getPlace(wanted.toUpperCase());
  let current = ctx.session.placeCode;
  const segments = wanted.split(/\s*>\s*/).filter(Boolean);
  if (segments.length === 0) return null;
  const provinces = ctx.placeProvider.listProvinces ? await ctx.placeProvider.listProvinces() : [];
  for (let i = 0; i < segments.length; i++) {
    const segment = norm(segments[i]!);
    if (i === 0 && current === "RW") {
      const province = provinces.find((p) => norm(p.nameRw) === segment || norm(p.nameEn ?? "") === segment);
      if (province) {
        current = province.code;
        continue;
      }
    }
    const children = await ctx.placeProvider.listChildren(current);
    const hit = children.find((c) => norm(c.nameRw) === segment || norm(c.nameEn ?? "") === segment);
    if (!hit) return null;
    current = hit.code;
  }
  return ctx.placeProvider.getPlace(current);
}

export async function bulkImportLeaders(ctx: ServiceContext, rows: Array<BulkRow & { line?: number }>): Promise<ServiceResult<BulkResult>> {
  if (rows.length === 0) return err("validation_failed", "Nta murongo uriho.", "There are no lines.");
  if (rows.length > BULK_MAX_ROWS) {
    return err("validation_failed", `Imirongo irenze ${BULK_MAX_ROWS}.`, `More than ${BULK_MAX_ROWS} lines.`);
  }
  const result: BulkResult = { created: 0, skipped: 0, failed: [] };
  const fail = (line: number, reasonRw: string, reasonEn: string) => result.failed.push({ line, reasonRw, reasonEn });

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const line = row.line ?? i + 1;
    if (!row.place?.trim() || !row.name?.trim()) {
      fail(line, "Hakenewe aho n'amazina.", "Place and name are required.");
      continue;
    }
    const place = await resolvePlace(ctx, row.place);
    if (!place) {
      fail(line, `Aho "${row.place}" ntihabonetse.`, `Place "${row.place}" was not found.`);
      continue;
    }
    const position = POSITION_BY_PLACE_LEVEL[place.level];
    if (!position) {
      fail(line, "Kuri uru rwego nta muyobozi wakongerwaho.", "No leader can be added at this level.");
      continue;
    }
    const { firstName, lastName } = splitRwandanName(row.name);
    const created = await createLeader(ctx, {
      placeScopeCode: place.code,
      positionCode: position,
      firstName,
      lastName,
      phone: row.phone?.trim() || null,
      email: row.email?.trim() || null,
    });
    if (created.ok) result.created++;
    else if (created.error.code === "position_conflict") result.skipped++;
    else fail(line, created.error.messageRw, created.error.messageEn);
  }
  return ok(result);
}
