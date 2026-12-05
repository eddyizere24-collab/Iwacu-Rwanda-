import { postAssistantConfirm } from "@/leaders/api/assistant";
import { buildDeps } from "../../_deps";

export async function POST(req: Request) {
  return postAssistantConfirm(req, buildDeps());
}
