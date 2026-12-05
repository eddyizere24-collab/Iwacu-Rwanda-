import { getLeaders, postLeaders } from "@/leaders/api/leaders";
import { buildDeps } from "../_deps";

export async function GET(req: Request) {
  return getLeaders(req, buildDeps());
}

export async function POST(req: Request) {
  return postLeaders(req, buildDeps());
}
