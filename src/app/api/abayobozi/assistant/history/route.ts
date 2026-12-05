import { getAssistantHistory } from "@/leaders/api/assistant";
import { buildDeps } from "../../_deps";

export async function GET(req: Request) {
  return getAssistantHistory(req, buildDeps());
}
