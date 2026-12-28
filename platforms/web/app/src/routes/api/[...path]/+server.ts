import type { RequestHandler } from "./$types";
import { fetchApi } from "$lib/server/api-proxy";

const handler: RequestHandler = async ({ request, platform, params }) => {
  const response = await fetchApi(platform, `/${params.path}`, request);
  if (!response) {
    return Response.json({ error: "API Worker binding is not configured." }, { status: 503 });
  }
  return response;
};

export const GET = handler;
export const HEAD = handler;
export const OPTIONS = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
