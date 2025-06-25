import { RPCHandler } from "@orpc/server/fetch";
import { WorkerEntrypoint } from "cloudflare:workers";
import { createContext } from "./infra/orpc";
import { appRouter } from "./app-router";
import { buildDatabase } from "./infra/db";
import { buildAuthClient } from "./infra/auth-service";
import { buildGetGameSessionByConnectionString } from "./modules/game-session/game-session-service";
import { buildLogger } from "./infra/logger";

type Bindings = {
  DB: D1Database;
};

const handler = new RPCHandler(appRouter);
const logger = buildLogger();

export default class CommonService extends WorkerEntrypoint<Bindings> {
  async fetch(request: Request): Promise<Response> {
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
    const { env } = this;
    if (url.pathname.startsWith("/rpc")) {
      const { response } = await handler.handle(request, {
        prefix: "/rpc",
        context: await createContext({ request, env, logger }),
      });
      return response ?? new Response("Not Found", { status: 404 });
    }
    if (
      url.pathname.startsWith("/api/auth") &&
      ["POST", "GET"].includes(request.method)
    ) {
      const { authClient } = await createContext({ request, env, logger });
      return authClient.handler(request);
    }
    return new Response("Not Found", { status: 404 });
  }

  getSession(sessionToken: string) {
    const db = buildDatabase({ db: this.env.DB });
    const authClient = buildAuthClient({ db });
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${sessionToken}`);
    return authClient.api.getSession({
      headers,
    });
  }

  async validateConnection(connectionString: string) {
    const db = buildDatabase({ db: this.env.DB });
    await buildGetGameSessionByConnectionString({ db, logger })(
      connectionString,
    );
    return true;
  }
}
