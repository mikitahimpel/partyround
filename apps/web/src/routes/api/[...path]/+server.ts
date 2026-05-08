import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

type CloudflarePlatform = {
  env?: Record<string, unknown>;
};

const summarizeBinding = (value: unknown) => ({
  configured: value !== undefined && value !== null,
  type: typeof value,
  isString: typeof value === "string",
  length: typeof value === "string" ? value.length : undefined,
});

const serializeThrown = (error: unknown) => ({
  name: error && typeof error === "object" ? (error as { name?: string }).name : undefined,
  message: error instanceof Error ? error.message : String(error),
  stack: error instanceof Error ? error.stack : undefined,
});

const loadServerApp = async () => {
  const server = await import("@partyround/server");
  return server.app;
};

const handleAuthDiagnostics = async (request: Request, env: Record<string, unknown>) => {
  if (!env.DIAGNOSTIC_TOKEN || request.headers.get("x-diagnostic-token") !== env.DIAGNOSTIC_TOKEN) {
    return json({ error: "Not found" }, { status: 404 });
  }

  const envSummary = {
    db: summarizeBinding(env.DB),
    roomDo: summarizeBinding(env.ROOM_DO),
    images: summarizeBinding(env.IMAGES),
    betterAuthSecret: summarizeBinding(env.BETTER_AUTH_SECRET),
    betterAuthUrl: summarizeBinding(env.BETTER_AUTH_URL),
    diagnosticToken: summarizeBinding(env.DIAGNOSTIC_TOKEN),
  };

  try {
    const app = await loadServerApp();
    const url = new URL("/diagnostics/auth", request.url);
    const response = await app.fetch(new Request(url.toString(), request), env);

    return json({
      env: envSummary,
      serverProbe: {
        status: response.status,
        contentType: response.headers.get("content-type"),
        body: await response.text(),
      },
    });
  } catch (error) {
    return json({
      env: envSummary,
      serverProbe: {
        thrown: serializeThrown(error),
      },
    });
  }
};

const handler: RequestHandler = async ({ request, platform, params }) => {
  const env = (platform as CloudflarePlatform | undefined)?.env ?? {};
  const url = new URL(request.url);

  if (params.path === "diagnostics/auth" || url.pathname === "/api/diagnostics/auth") {
    return handleAuthDiagnostics(request, env);
  }

  url.pathname = `/${params.path}`;
  const rewrittenRequest = new Request(url.toString(), request);

  try {
    const app = await loadServerApp();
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
