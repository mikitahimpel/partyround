import { getContext, setContext } from "svelte";
import { PUBLIC_GAME_SERVER_URL } from "$env/static/public";
import { createORPCClient } from "@orpc/client";
import { experimental_RPCLink as RPCLink } from "@orpc/client/websocket";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { AppRouter } from "../../../../../game-service/src/app-router";
import { getSessionToken } from "../system-repository";

function buildORPCClient() {
  const websocket = new WebSocket(
    `${PUBLIC_GAME_SERVER_URL}/session/123?sessionToken=${getSessionToken()}`,
  );
  const client: RouterClient<AppRouter> = createORPCClient(
    new RPCLink({
      websocket,
    }),
  );
  return client;
}

const ORPC_CLIENT_TOKEN = Symbol("ORPC_CLIENT_TOKEN");

export const provideORPCClient = () =>
  setContext(ORPC_CLIENT_TOKEN, buildORPCClient());

export const injectORPCClient = () =>
  getContext<ReturnType<typeof buildORPCClient>>(ORPC_CLIENT_TOKEN);

function buildORPCQueryClient() {
  return createTanstackQueryUtils(injectORPCClient());
}

const ORPC_QUERY_TOKEN = Symbol("ORPC_QUERY_TOKEN");

export const provideORPC = () =>
  setContext(ORPC_QUERY_TOKEN, buildORPCQueryClient());

export const injectORPC = () =>
  getContext<ReturnType<typeof buildORPCQueryClient>>(ORPC_QUERY_TOKEN);
