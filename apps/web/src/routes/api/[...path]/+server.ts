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

  try {
    return await app.fetch(rewrittenRequest, env);
  } catch (error) {
    console.error("API error:", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
