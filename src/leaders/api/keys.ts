/**
 * src/leaders/api/keys.ts
 * Section 13: "Keys: GET /keys?place= · POST /keys/reset (place) —
 * level above only"
 */
import { z } from "zod";
import { viewKey, resetKey } from "../service/keysService";
import { jsonOk, jsonErrFromServiceError, jsonErr, parseJsonBody, getSession, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";
import type { ServiceContext } from "../service/context";

function buildCtx(session: NonNullable<ReturnType<typeof getSession>>, deps: ApiDeps): ServiceContext {
  return { session, repos: deps.repos, placeProvider: deps.placeProvider };
}

export async function getKey(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const url = new URL(req.url);
  const place = url.searchParams.get("place");
  if (!place) return jsonErr({ code: "validation_failed", messageRw: "Ushaka 'place'.", messageEn: "Missing 'place'." });

  const result = await viewKey(buildCtx(session, deps), place);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk({ keyValue: result.data });
}

const resetSchema = z.object({ place: z.string().min(1) });

export async function postKeyReset(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, resetSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const result = await resetKey(buildCtx(session, deps), parsed.data.place);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk({ keyValue: result.data });
}
