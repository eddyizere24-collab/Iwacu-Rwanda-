import { NextRequest } from "next/server";
import { z } from "zod";
import { readJson, registryJson, requireLeaderAdmin } from "@/lib/leaders/registry-api";
import { officeDbError } from "@/lib/office/office-api";
import { LEARNING_SQL, learningQuery } from "@/lib/learning/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The main database functions allow only an active national super admin. They are
// always called first, so their refusal also protects the newer entries in Neon.
export async function GET(request: NextRequest) {
  const auth = await requireLeaderAdmin();
  if (!auth.ok) return auth.response;
  const status = request.nextUrl.searchParams.get("status") === "approved" ? "approved" : "pending";
  const { data, error } = await auth.context.supabase.rpc("list_learning_v1", { p_status: status, p_limit: 200 });
  if (error) return officeDbError(error, "Ibyatanzwe ntibishoboye kuboneka.");
  const newer = await learningQuery(LEARNING_SQL.list, [status]);
  if (!newer.ok || !Array.isArray(newer.value)) {
    return registryJson({ status: "error", message_kiny: "Ibyatanzwe ntibishoboye kuboneka." }, 503);
  }
  return registryJson({ status: "success", items: [...(data ?? []), ...newer.value] });
}

const Decision = z.object({ id: z.number().int().positive(), decision: z.enum(["approve", "reject"]) });

export async function PATCH(request: NextRequest) {
  const auth = await requireLeaderAdmin();
  if (!auth.ok) return auth.response;
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = Decision.safeParse(body.value);
  if (!parsed.success) return registryJson({ status: "error", message_kiny: "Icyemezo ntabwo cyemewe." }, 422);
  const { data, error } = await auth.context.supabase.rpc("review_learning_v1", {
    p_id: parsed.data.id,
    p_decision: parsed.data.decision,
  });
  if (error) return officeDbError(error, "Ntibyashobotse kubika icyemezo.");
  const newer = await learningQuery(
    parsed.data.decision === "approve" ? LEARNING_SQL.approve : LEARNING_SQL.reject,
    [parsed.data.id],
  );
  if (!newer.ok) return registryJson({ status: "error", message_kiny: "Ntibyashobotse kubika icyemezo." }, 503);
  if (data !== true && newer.value !== true) return registryJson({ status: "error", message_kiny: "Iki cyatanzwe nticyabonetse." }, 404);
  return registryJson({ status: "success" });
}
