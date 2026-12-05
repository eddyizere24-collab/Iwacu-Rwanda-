/**
 * src/leaders/service/area.ts
 * Section 6 "Aho nyobora": drill-down list of the places directly
 * below a given place, each with a small status chip (leader recorded
 * or not).
 */
import { canAct } from "../scope";
import { placeLevelToLeaderLevel } from "../levels";
import { ok, err, type ServiceContext, type ServiceResult } from "./context";
import type { Place } from "../adapters";

export interface AreaChild {
  place: Place;
  hasLeader: boolean | null; // null when this place level never holds a recorded leader (e.g. the country level)
}

export interface AreaView {
  parent: Place;
  children: AreaChild[];
}

export async function getAreaChildren(ctx: ServiceContext, parentCode: string): Promise<ServiceResult<AreaView>> {
  if (!canAct(ctx.session, parentCode)) {
    return err("forbidden", "Ntabwo wemerewe kureba aha.", "You're not allowed to view this place.");
  }
  const parent = await ctx.placeProvider.getPlace(parentCode);
  if (!parent) {
    return err("invalid_place", "Aho ntago bizwi.", "That place could not be found.");
  }
  const children = await ctx.placeProvider.listChildren(parentCode);
  const leaderLevel = children[0] ? placeLevelToLeaderLevel(children[0].level) : null;

  let withoutLeader = new Set<string>();
  if (leaderLevel) {
    const codes = children.map((c) => c.code);
    const missing = await ctx.repos.leaders.listPlacesWithoutActiveLeader(parentCode, leaderLevel, codes);
    withoutLeader = new Set(missing);
  }

  const result: AreaChild[] = children.map((place) => ({
    place,
    hasLeader: leaderLevel ? !withoutLeader.has(place.code) : null,
  }));

  return ok({ parent, children: result });
}
