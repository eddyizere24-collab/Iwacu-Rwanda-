import { getConversationThread } from "@/leaders/api/messages";
import { buildDeps } from "../../_deps";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return getConversationThread(req, buildDeps(), id);
}
