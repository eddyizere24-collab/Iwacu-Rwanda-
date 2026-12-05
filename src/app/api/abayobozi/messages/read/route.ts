import { postMessageRead } from "@/leaders/api/messages";
import { buildDeps } from "../../_deps";

export async function POST(req: Request) {
  return postMessageRead(req, buildDeps());
}
