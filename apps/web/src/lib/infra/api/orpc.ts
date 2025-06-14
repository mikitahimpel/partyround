import { PUBLIC_SERVER_URL } from "$env/static/public";
import { createORPCClient } from "@orpc/client";
import { experimental_RPCLink as RPCLink } from "@orpc/client/websocket";
import type { RouterClient } from "@orpc/server";
import type { AppRouter } from "../../../../../partykit-app/src/app.router";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";

const websocket = new WebSocket(
  `${PUBLIC_SERVER_URL}/session/123?userId=${Math.random()}`,
);

export const link = new RPCLink({
  websocket,
});

export const client: RouterClient<AppRouter> = createORPCClient(link);

export const orpc = createTanstackQueryUtils(client);
