import { getContext, setContext } from "svelte";

const API_CTX = Symbol("api-client");

export type TokenProvider = () => string | null;

export interface ApiClient {
  readonly fetch: (path: string, init?: RequestInit) => Promise<Response>;
  readonly get: <T = unknown>(path: string) => Promise<T>;
  readonly post: <T = unknown>(path: string, body: unknown) => Promise<T>;
}

export function createApiClient(baseUrl: string, getToken: TokenProvider): ApiClient {
  const authFetch = (path: string, init?: RequestInit): Promise<Response> => {
    const token = getToken();
    const headers = new Headers(init?.headers);
    headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return globalThis.fetch(`${baseUrl}${path}`, { ...init, headers });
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
