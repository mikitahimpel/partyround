import { RPCHandler } from "@orpc/server/fetch";
import { createContext } from "./infra/orpc";
import { appRouter } from "./app-router";

type Bindings = {
  DB: D1Database;
};

const handler = new RPCHandler(appRouter);

export default {
  async fetch(request: Request, env: Bindings): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    const url = new URL(request.url);

    if (url.pathname.startsWith("/rpc")) {
      const { response } = await handler.handle(request, {
        prefix: "/rpc",
        context: await createContext({ request, env }),
      });
      return response ?? new Response("Not Found", { status: 404 });
    }

    if (
      url.pathname.startsWith("/api/auth") &&
      ["POST", "GET"].includes(request.method)
    ) {
      const { authClient } = await createContext({ request, env });
      return authClient.handler(request);
    }

    return new Response("Not Found", { status: 404 });
  },
};
