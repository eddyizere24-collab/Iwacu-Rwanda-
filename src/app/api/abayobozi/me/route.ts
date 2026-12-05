import { getMe } from "@/leaders/api/session";
import { buildDeps } from "../_deps";

export async function GET(req: Request) {
  return getMe(req, buildDeps());
}
