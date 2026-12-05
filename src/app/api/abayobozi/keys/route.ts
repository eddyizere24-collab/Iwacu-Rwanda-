import { getKey } from "@/leaders/api/keys";
import { buildDeps } from "../_deps";

export async function GET(req: Request) {
  return getKey(req, buildDeps());
}
