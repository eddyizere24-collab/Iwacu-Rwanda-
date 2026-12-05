import { getVillages, postVillages } from "@/leaders/api/villages";
import { buildDeps } from "../_deps";

export async function GET(req: Request) {
  return getVillages(req, buildDeps());
}

export async function POST(req: Request) {
  return postVillages(req, buildDeps());
}
