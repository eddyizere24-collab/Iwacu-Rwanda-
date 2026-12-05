/**
 * src/leaders/service/keysService.ts
 * Wraps keys.ts with the section 5 permission rule ("May issue keys
 * for"). keys.ts itself stays permission-agnostic and pure.
 */
import { canIssueKeyFor, canAct } from "../scope";
import { getCurrentKey, issueOrResetKey } from "../keys";
import { officeLevelToPlaceLevel, placeLevelToOfficeLevel } from "../levels";
import { ok, err, type ServiceContext, type ServiceResult } from "./context";

/**
 * Section 4: "a small key icon opens a sheet showing the current key".
 * Viewing uses the general canAct rule (the same offices that can see
 * a place in "Aho nyobora" can see its key).
 */
export async function viewKey(ctx: ServiceContext, targetPlaceCode: string): Promise<ServiceResult<string | null>> {
  if (!canAct(ctx.session, targetPlaceCode)) {
    return err("forbidden", "Ntabwo wemerewe kureba uyu mubare w'ibanga.", "You're not allowed to view this key.");
  }
  const place = await ctx.placeProvider.getPlace(targetPlaceCode);
  const officeLevel = place ? placeLevelToOfficeLevel(place.level) : null;
  if (!officeLevel) {
    return err("invalid_place", "Aha ntabwo hafite umubare w'ibanga.", "This place has no key.");
  }
  const key = await getCurrentKey(ctx.repos.keys, officeLevel, targetPlaceCode);
  return ok(key);
}

/**
 * Section 4 "Hindura": generates a new random 6-digit key for the
 * target office. Only the office directly above may do this
 * (scope.canIssueKeyFor) — e.g. a district resets one of its sectors'
 * keys, never a cell's.
 */
export async function resetKey(ctx: ServiceContext, targetPlaceCode: string): Promise<ServiceResult<string>> {
  const place = await ctx.placeProvider.getPlace(targetPlaceCode);
  if (!place) {
    return err("invalid_place", "Aho ntago bizwi.", "That place could not be found.");
  }
  const targetLevel = placeLevelToOfficeLevel(place.level);
  if (!targetLevel) {
    return err("invalid_place", "Aha ntabwo hafite umubare w'ibanga.", "This place has no key.");
  }
  const allowed = canIssueKeyFor(ctx.session, {
    level: targetLevel,
    placeCode: targetPlaceCode,
    parentPlaceCode: place.parentCode,
  });
  if (!allowed) {
    return err(
      "forbidden",
      "Ntabwo wemerewe guhindura uyu mubare w'ibanga. Hamagara urwego ruri hejuru.",
      "You're not allowed to reset this key. Contact the office above.",
    );
  }
  const newKey = await issueOrResetKey(ctx.repos.keys, targetLevel, targetPlaceCode, ctx.session.level);
  return ok(newKey);
}

export { officeLevelToPlaceLevel };
