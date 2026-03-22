import { getContext, setContext } from "svelte";
import { PUBLIC_GAME_SERVER_URL } from "$env/static/public";
import { createORPCClient } from "@orpc/client";
import { experimental_RPCLink as RPCLink } from "@orpc/client/websocket";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { WebSocket } from "partysocket";
import type { AppRouter } from "../../../../../game-service/src/app-router";
import { getSessionToken } from "../system-repository";

function buildGameServiceClient(connectionString: string) {
  const websocket = new WebSocket(
    `${PUBLIC_GAME_SERVER_URL}/session/${connectionString}?sessionToken=${getSessionToken()}`,
  );
  const client: RouterClient<AppRouter> = createORPCClient(
    new RPCLink({
      websocket,
    }),
  );
  return client;
}

const GAME_SERVICE_CLIENT_TOKEN = Symbol("GAME_SERVICE_CLIENT_TOKEN");

export const provideGameServiceClient = (connectionString: string) =>
  setContext(
    GAME_SERVICE_CLIENT_TOKEN,
    buildGameServiceClient(connectionString),
  );

export const injectGameServiceClient = () =>
  getContext<ReturnType<typeof buildGameServiceClient>>(
    GAME_SERVICE_CLIENT_TOKEN,
  );

function buildGameServiceQueryClient() {
  return createTanstackQueryUtils(injectGameServiceClient());
}

const GAME_SERVICE_QUERY_TOKEN = Symbol("GAME_SERVICE_QUERY_TOKEN");

export const provideGameServiceQueryClient = () =>
  setContext(GAME_SERVICE_QUERY_TOKEN, buildGameServiceQueryClient());

export const injectGameServiceQueryClient = () =>
  getContext<ReturnType<typeof buildGameServiceQueryClient>>(
    GAME_SERVICE_QUERY_TOKEN,
  );
