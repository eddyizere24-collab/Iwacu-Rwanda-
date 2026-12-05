import { postKeyReset } from "@/leaders/api/keys";
import { buildDeps } from "../../_deps";

export async function POST(req: Request) {
  return postKeyReset(req, buildDeps());
}
