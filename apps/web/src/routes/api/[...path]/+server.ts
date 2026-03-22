import { app } from "@party-games/server";
import type { RequestHandler } from "./$types";

const handler: RequestHandler = async ({ request, platform }) => {
  const env = (platform as any)?.env ?? {};
  return app.fetch(request, env);
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
