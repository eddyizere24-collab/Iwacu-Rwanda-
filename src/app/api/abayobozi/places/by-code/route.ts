import { getPlacesByCode } from "@/leaders/api/places";
import { buildDeps } from "../../_deps";

export async function GET(req: Request) {
  return getPlacesByCode(req, buildDeps());
}
