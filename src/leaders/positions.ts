/**
 * src/leaders/positions.ts
 *
 * Section 6: "Positions by level (store codes, show Kinyarwanda/English
 * titles from the dictionary) ... The owner will correct the positions
 * list later, so keep it as simple data." This is the ONE file to edit
 * when positions change. Titles themselves are never hard-coded here —
 * each position points at an i18n key (section 10: no hard-coded text
 * in components), so DECISIONS.md is the place to note that exact
 * deputy-mayor titles are placeholders pending the owner's correction.
 */
import type { LeaderLevel } from "./repo/types";
import type { Dictionary } from "./i18n/rw";

export interface Position {
  code: string;
  level: LeaderLevel;
  labelKey: keyof Dictionary["positions"];
}

export const POSITIONS: Position[] = [
  { code: "mayor", level: "akarere", labelKey: "mayor" },
  { code: "deputy_mayor_economic", level: "akarere", labelKey: "deputyMayorEconomic" },
  { code: "deputy_mayor_social", level: "akarere", labelKey: "deputyMayorSocial" },
  { code: "sector_exec_secretary", level: "umurenge", labelKey: "sectorExecSecretary" },
  { code: "cell_exec_secretary", level: "akagari", labelKey: "cellExecSecretary" },
  { code: "village_leader", level: "umudugudu", labelKey: "villageLeader" },
];

export function positionsForLevel(level: LeaderLevel): Position[] {
  return POSITIONS.filter((p) => p.level === level);
}

export function getPosition(code: string): Position | undefined {
  return POSITIONS.find((p) => p.code === code);
}

export function isValidPositionForLevel(code: string, level: LeaderLevel): boolean {
  const position = getPosition(code);
  return position !== undefined && position.level === level;
}
