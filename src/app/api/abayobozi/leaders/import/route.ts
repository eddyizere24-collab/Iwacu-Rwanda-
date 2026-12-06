import { postLeadersImport } from "@/leaders/api/leaders";
import { buildDeps } from "../../_deps";

export async function POST(req: Request) {
  return postLeadersImport(req, buildDeps());
}
