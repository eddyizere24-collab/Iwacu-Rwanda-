/**
 * src/leaders/api/villages.ts
 * Section 13: "Villages: GET /villages?cell= · POST /villages"
 */
import { z } from "zod";
import { listVillages, registerVillage } from "../service/villages";
import { jsonOk, jsonErrFromServiceError, jsonErr, parseJsonBody, getSession, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";
import type { ServiceContext } from "../service/context";

function buildCtx(session: NonNullable<ReturnType<typeof getSession>>, deps: ApiDeps): ServiceContext {
  return { session, repos: deps.repos, placeProvider: deps.placeProvider };
}

export async function getVillages(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const url = new URL(req.url);
  const cell = url.searchParams.get("cell");
  if (!cell) return jsonErr({ code: "validation_failed", messageRw: "Ushaka 'cell'.", messageEn: "Missing 'cell'." });

  const result = await listVillages(buildCtx(session, deps), cell);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

const createVillageSchema = z.object({
  cellScopeCode: z.string().min(1),
  nameKiny: z.string().min(1).max(100),
});

export async function postVillages(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, createVillageSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const result = await registerVillage(buildCtx(session, deps), parsed.data.cellScopeCode, parsed.data.nameKiny);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data, 201);
}
