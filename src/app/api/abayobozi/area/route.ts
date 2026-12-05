import { getArea } from "@/leaders/api/area";
import { buildDeps } from "../_deps";

export async function GET(req: Request) {
  return getArea(req, buildDeps());
}
