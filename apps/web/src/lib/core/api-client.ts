import { getContext, setContext } from "svelte";
import { hc } from "hono/client";
import type { app } from "@party-games/server";

const API_CTX = Symbol("api-client");

export type ApiClient = ReturnType<typeof hc<typeof app>>;

export type TokenProvider = () => string | null;

export function createApiClient(baseUrl: string, getToken: TokenProvider): ApiClient {
  const authFetch: typeof globalThis.fetch = (input, init) => {
    const token = getToken();
    const headers = new Headers(init?.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return globalThis.fetch(input, { ...init, headers });
  };

  return hc<typeof app>(baseUrl, { fetch: authFetch });
}

export const setApiClient = (client: ApiClient) => setContext(API_CTX, client);
export const getApiClient = (): ApiClient => getContext(API_CTX);
