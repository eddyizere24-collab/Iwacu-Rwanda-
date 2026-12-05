/**
 * src/leaders/scope.ts
 *
 * Section 5: "A logged-in office at place P may read and write anything
 * whose place is P or a descendant of P." Implemented ONCE, here, using
 * code-prefix logic. Every API handler and every assistant tool calls
 * into this file — never re-implements the rule in the UI or anywhere
 * else.
 *
 * This file is deliberately pure (no I/O, no provider calls) so it is
 * trivial to test exhaustively: see tests/scope.test.ts for the full
 * allowed/denied matrix required by section 14.
 */

/** The four office levels that can log in (section 4). Villages never log in. */
export type OfficeLevel = "igihugu" | "akarere" | "umurenge" | "akagari";

export const OFFICE_LEVELS: readonly OfficeLevel[] = ["igihugu", "akarere", "umurenge", "akagari"];

export interface SessionScope {
  level: OfficeLevel;
  placeCode: string;
}

/**
 * True when `targetCode` is `scopeCode` itself, or a descendant of it.
 * Place codes are prefix-stable (section 2): a child's code always
 * starts with its parent's code followed by "-".
 */
export function isSelfOrDescendant(scopeCode: string, targetCode: string): boolean {
  return targetCode === scopeCode || targetCode.startsWith(`${scopeCode}-`);
}

/**
 * The general "manage" rule (section 5, "May manage" column): read/write
 * anything at or below the session's own place. Covers leaders, villages,
 * and browsing "My area" for every level, including igihugu ("everything").
 */
export function canAct(session: SessionScope, targetPlaceCode: string): boolean {
  return isSelfOrDescendant(session.placeCode, targetPlaceCode);
}

/** The office level one step below `level`, or null if there is none (akagari). */
export function nextOfficeLevel(level: OfficeLevel): OfficeLevel | null {
  const idx = OFFICE_LEVELS.indexOf(level);
  const next = OFFICE_LEVELS[idx + 1];
  return next ?? null;
}

/** The office level one step above `level`, or null for igihugu. */
export function parentOfficeLevel(level: OfficeLevel): OfficeLevel | null {
  const idx = OFFICE_LEVELS.indexOf(level);
  const prev = idx <= 0 ? undefined : OFFICE_LEVELS[idx - 1];
  return prev ?? null;
}

/**
 * Section 4 "Keys": "The key of an office is issued by the office
 * directly above it." Akagari issues no keys at all ("May issue keys
 * for" = nobody). The target must be a DIRECT child place of the
 * session's own place — not any descendant — and one office level down.
 */
export function canIssueKeyFor(
  session: SessionScope,
  target: { level: OfficeLevel; placeCode: string; parentPlaceCode: string | null },
): boolean {
  const expectedChildLevel = nextOfficeLevel(session.level);
  if (!expectedChildLevel) return false;
  if (target.level !== expectedChildLevel) return false;
  return target.parentPlaceCode === session.placeCode;
}

/**
 * Section 5 "May message" column. An office may message:
 *   - any descendant office (covers "own sectors"/"own cells" for
 *     akarere, "own cells" for umurenge, and "any office" for igihugu,
 *     since every office is a descendant of the country place), and
 *   - its own direct parent office (covers "national" for akarere,
 *     "its district" for umurenge, "its sector" for akagari).
 * `sessionParentPlaceCode` is the place code of the session office's
 * own direct parent (null for igihugu, which has none).
 */
export function canMessage(
  session: SessionScope,
  sessionParentPlaceCode: string | null,
  target: { placeCode: string },
): boolean {
  if (target.placeCode === session.placeCode) return false; // no messaging yourself
  const isDescendant = isSelfOrDescendant(session.placeCode, target.placeCode);
  const isDirectParent = sessionParentPlaceCode !== null && target.placeCode === sessionParentPlaceCode;
  return isDescendant || isDirectParent;
}

/**
 * Section 7 broadcast ("Ohereza ku bose"): all offices DIRECTLY below
 * the session's office — one level down only, never the whole subtree.
 */
export function canBroadcastTo(
  session: SessionScope,
  target: { parentPlaceCode: string | null },
): boolean {
  return target.parentPlaceCode === session.placeCode;
}
