import { getHome } from "@/leaders/api/home";
import { buildDeps } from "../_deps";

export async function GET(req: Request) {
  return getHome(req, buildDeps());
}
