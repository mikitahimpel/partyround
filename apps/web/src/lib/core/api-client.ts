import { getContext, setContext } from "svelte";

const API_CTX = Symbol("api-client");

export type ApiClient = {
  readonly fetch: (path: string, init?: RequestInit) => Promise<Response>;
  readonly get: <T = unknown>(path: string) => Promise<T>;
  readonly post: <T = unknown>(path: string, body: unknown) => Promise<T>;
};

export function createApiClient(baseUrl: string): ApiClient {
  const authFetch = (path: string, init?: RequestInit): Promise<Response> => {
    const headers = new Headers(init?.headers);
    headers.set("Content-Type", "application/json");
    return globalThis.fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  };

  return {
    fetch: authFetch,
    get: async <T = unknown>(path: string): Promise<T> => {
      const response = await authFetch(path);
      return response.json() as Promise<T>;
    },
    post: async <T = unknown>(path: string, body: unknown): Promise<T> => {
      const response = await authFetch(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      return response.json() as Promise<T>;
    },
  };
}

export const setApiClient = (client: ApiClient) => setContext(API_CTX, client);
export const getApiClient = (): ApiClient => getContext(API_CTX);
