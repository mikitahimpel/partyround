import { app } from "@party-games/server";
import type { RequestHandler } from "./$types";

type CloudflarePlatform = {
  env?: Record<string, unknown>;
};

const handler: RequestHandler = async ({ request, platform }) => {
  const env = (platform as CloudflarePlatform | undefined)?.env ?? {};
  return app.fetch(request, env);
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
