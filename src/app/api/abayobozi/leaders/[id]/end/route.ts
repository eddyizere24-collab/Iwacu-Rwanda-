import { postLeaderEnd } from "@/leaders/api/leaders";
import { buildDeps } from "../../../_deps";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return postLeaderEnd(req, buildDeps(), id);
}
