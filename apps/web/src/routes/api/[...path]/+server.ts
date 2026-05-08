import type { RequestHandler } from "./$types";

type CloudflarePlatform = {
  env?: {
    API_WORKER?: Fetcher;
  };
};

const handler: RequestHandler = async ({ request, platform, params }) => {
  const apiWorker = (platform as CloudflarePlatform | undefined)?.env?.API_WORKER;
  const url = new URL(request.url);

  if (!apiWorker) {
    return Response.json({ error: "API Worker binding is not configured." }, { status: 503 });
  }

  url.pathname = `/${params.path}`;
  return apiWorker.fetch(new Request(url.toString(), request));
};

export const GET = handler;
export const HEAD = handler;
export const OPTIONS = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
