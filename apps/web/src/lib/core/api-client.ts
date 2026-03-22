import { getContext, setContext } from "svelte";
import { hc } from "hono/client";
import type { app } from "@party-games/server";

const API_CTX = Symbol("api-client");

type App = typeof app;
export type ApiClient = ReturnType<typeof hc<App>>;

export type TokenProvider = () => string | null;

export function createApiClient(baseUrl: string, getToken: TokenProvider): ApiClient {
  return hc<App>(baseUrl, {
    headers: () => {
      const token = getToken();
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
  });
}

export const setApiClient = (client: ApiClient) => setContext(API_CTX, client);
export const getApiClient = (): ApiClient => getContext(API_CTX);
