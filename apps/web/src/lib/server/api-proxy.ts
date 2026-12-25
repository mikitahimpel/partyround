import { PARTYROUND_API_ORIGIN } from "$app/env/private";

type CloudflarePlatform = {
  env?: {
    API_WORKER?: Fetcher;
  };
};

const getApiOrigin = () => PARTYROUND_API_ORIGIN?.replace(/\/+$/, "");

export const fetchApi = (
  platform: App.Platform | undefined,
  path: string,
  request: Request,
): Promise<Response> | undefined => {
  const apiWorker = (platform as CloudflarePlatform | undefined)?.env?.API_WORKER;
  const url = new URL(request.url);
  url.pathname = path;

  if (apiWorker) {
    return apiWorker.fetch(new Request(url.toString(), request));
  }

  const apiOrigin = getApiOrigin();
  if (!apiOrigin) return undefined;

  const target = new URL(`${apiOrigin}${path}`);
  target.search = url.search;
  return fetch(new Request(target.toString(), request));
};
