/**
 * src/leaders/service/home.ts
 * Section 6 "Ahabanza / Home": "a compact to-do list: places in my
 * territory that have no leader recorded (tap to add one) and unread
 * messages. Nothing else."
 */
import { nextLeaderLevel, leaderLevelToPlaceLevel } from "../levels";
import { ok, type ServiceContext, type ServiceResult } from "./context";

export interface HomeTodo {
  placesWithoutLeader: string[]; // place codes, directly below the session's office
  unreadMessages: number;
}

export async function getHomeTodo(ctx: ServiceContext): Promise<ServiceResult<HomeTodo>> {
  const childLeaderLevel = nextLeaderLevel(ctx.session.level);
  const childPlaceLevel = leaderLevelToPlaceLevel(childLeaderLevel);
  const children = await ctx.placeProvider.listChildren(ctx.session.placeCode);
  const candidateCodes = children.filter((p) => p.level === childPlaceLevel).map((p) => p.code);

  const placesWithoutLeader = await ctx.repos.leaders.listPlacesWithoutActiveLeader(
    ctx.session.placeCode,
    childLeaderLevel,
    candidateCodes,
  );
  const unreadMessages = await ctx.repos.messages.countUnread({
    level: ctx.session.level,
    placeScopeCode: ctx.session.placeCode,
  });

  return ok({ placesWithoutLeader, unreadMessages });
}
