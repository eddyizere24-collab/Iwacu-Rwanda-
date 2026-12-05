import { postMessageBroadcast } from "@/leaders/api/messages";
import { buildDeps } from "../../_deps";

export async function POST(req: Request) {
  return postMessageBroadcast(req, buildDeps());
}
