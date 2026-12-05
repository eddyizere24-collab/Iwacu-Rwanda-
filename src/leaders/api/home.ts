/**
 * src/leaders/api/home.ts
 * Not in section 13's suggested list by name, but needed for the
 * Ahabanza tab (section 6) — a small convenience endpoint over
 * service/home.ts so the UI doesn't have to combine two calls itself.
 */
import { getHomeTodo } from "../service/home";
import { jsonOk, jsonErrFromServiceError, getSession, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";

export async function getHome(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const result = await getHomeTodo({ session, repos: deps.repos, placeProvider: deps.placeProvider });
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}
