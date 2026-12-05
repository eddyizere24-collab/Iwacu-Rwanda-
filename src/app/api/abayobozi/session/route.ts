import { postSession, deleteSession } from "@/leaders/api/session";
import { buildDeps } from "../_deps";

export async function POST(req: Request) {
  return postSession(req, buildDeps());
}

export async function DELETE(req: Request) {
  return deleteSession(req, buildDeps());
}
