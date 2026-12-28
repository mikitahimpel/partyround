import { env } from "cloudflare:workers";
import { PARTYROUND_API_ORIGIN } from "$app/env/private";

type WebWorkerEnv = {
  readonly API_WORKER?: Fetcher;
};

// The Cloudflare adapter no longer passes bindings as `event.platform`; they come from the
// Worker's `env`. Outside a Worker request (prerendering) reading it throws, and there is no
// binding to use anyway.
const readApiWorker = (): Fetcher | undefined => {
  try {
    return (env as WebWorkerEnv).API_WORKER;
  } catch {
    return undefined;
  }
};

const getApiOrigin = () => PARTYROUND_API_ORIGIN?.replace(/\/+$/, "");

// `fetch` hands back the body already decompressed but keeps the upstream encoding headers;
// passed on as they are, the client would try to decompress plain bytes.
const DECODED_BODY_HEADERS = ["content-encoding", "content-length"];
const SWITCHING_PROTOCOLS = 101;

const withDecodedBody = (response: Response) => {
  if (response.status === SWITCHING_PROTOCOLS) return response;
  const headers = new Headers(response.headers);
  for (const name of DECODED_BODY_HEADERS) headers.delete(name);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

export const fetchApi = (path: string, request: Request): Promise<Response> | undefined => {
  const apiWorker = readApiWorker();
  const url = new URL(request.url);
  url.pathname = path;

  if (apiWorker) {
    return apiWorker.fetch(new Request(url.toString(), request));
  }

  const apiOrigin = getApiOrigin();
  if (!apiOrigin) return undefined;

  const target = new URL(`${apiOrigin}${path}`);
  target.search = url.search;
  return fetch(new Request(target.toString(), request)).then(withDecodedBody);
};
