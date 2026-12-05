import { patchLeader } from "@/leaders/api/leaders";
import { buildDeps } from "../../_deps";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return patchLeader(req, buildDeps(), id);
}
