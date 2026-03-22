import { getContext, setContext } from "svelte";
import { hc } from "hono/client";
import type { app } from "@party-games/server";

const API_CTX = Symbol("api-client");

export type ApiClient = ReturnType<typeof hc<typeof app>>;

export const createApiClient = (baseUrl = "/api"): ApiClient => hc<typeof app>(baseUrl);

export const setApiClient = (client: ApiClient) => setContext(API_CTX, client);
export const getApiClient = (): ApiClient => getContext(API_CTX);
