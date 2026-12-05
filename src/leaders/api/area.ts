/**
 * src/leaders/api/area.ts
 * Not in section 13's named list, but needed for "Aho nyobora" (section
 * 6): GET /area?parent= returns the children of a place plus whether
 * each has a recorded leader.
 */
import { getAreaChildren } from "../service/area";
import { jsonOk, jsonErrFromServiceError, jsonErr, getSession, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";

export async function getArea(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const url = new URL(req.url);
  const parent = url.searchParams.get("parent") ?? session.placeCode;
  if (!parent) return jsonErr({ code: "validation_failed", messageRw: "Ushaka 'parent'.", messageEn: "Missing 'parent'." });

  const result = await getAreaChildren({ session, repos: deps.repos, placeProvider: deps.placeProvider }, parent);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}
