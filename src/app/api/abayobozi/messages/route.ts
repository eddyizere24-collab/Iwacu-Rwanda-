import { postMessage } from "@/leaders/api/messages";
import { buildDeps } from "../_deps";

export async function POST(req: Request) {
  return postMessage(req, buildDeps());
}
