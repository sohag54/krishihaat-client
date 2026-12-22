import { toNextJsHandler } from "better-auth/next-js";
import { getReadyAuth } from "@/lib/auth";

export async function GET(req: Request) {
  const handler = toNextJsHandler(await getReadyAuth());
  return handler.GET(req);
}

export async function POST(req: Request) {
  const handler = toNextJsHandler(await getReadyAuth());
  return handler.POST(req);
}
