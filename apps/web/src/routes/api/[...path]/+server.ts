import { app } from "@party-games/server";
import type { RequestHandler } from "./$types";

type CloudflarePlatform = {
  env?: Record<string, unknown>;
};

const handler: RequestHandler = async ({ request, platform, params }) => {
  const env = (platform as CloudflarePlatform | undefined)?.env ?? {};
  const url = new URL(request.url);
  url.pathname = `/${params.path}`;
  const rewrittenRequest = new Request(url.toString(), request);
  return app.fetch(rewrittenRequest, env);
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
