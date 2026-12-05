import { getConversations } from "@/leaders/api/messages";
import { buildDeps } from "../_deps";

export async function GET(req: Request) {
  return getConversations(req, buildDeps());
}
