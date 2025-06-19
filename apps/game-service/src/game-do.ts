import { call } from "@orpc/server";
import { experimental_RPCHandler as RPCHandler } from "@orpc/server/websocket";
import { experimental_HibernationPlugin as HibernationPlugin } from "@orpc/server/hibernation";
import { DurableObject } from "cloudflare:workers";
import { migrate } from "drizzle-orm/durable-sqlite/migrator";
import { appRouter } from "./app.router";
import { connectionRouter } from "./modules/connection";
import { createReactiveEndpointsHandler } from "./infra/orpc";
import { AppReactiveEndpoints } from "./infra/orpc";
import { extractUserId } from "./common/url";
import migrations from '../drizzle/migrations';
import { buildDatabase, CoreDatabase } from "./infra/db/db.service";

export class GameDO extends DurableObject {
  #logger = console;
  #handler = new RPCHandler(appRouter, {
    plugins: [new HibernationPlugin()],
  });
  #userIds = new Map<WebSocket, string>();
  #db: CoreDatabase;

  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env);
    this.#db = buildDatabase({ storage: ctx.storage });
    console.log(this.#db);
    ctx.blockConcurrencyWhile(async () => {
      await this.#migrate();
    });
  }

  async fetch(request: Request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 400 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const userId = extractUserId(request.url);
    this.#userIds.set(server, userId);
    this.ctx.acceptWebSocket(server);
    await call(
      connectionRouter.connect,
      {},
      {
        context: {
          userId,
          storage: this.ctx.storage,
          db: this.#db,
          logger: this.#logger,
          reactiveEndpointsHandler:
            createReactiveEndpointsHandler<AppReactiveEndpoints>(server, () =>
              this.ctx.getWebSockets(),
            ),
        },
      },
    );
    this.#logger.info("Connection completed");
    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(
    ws: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    await this.#handler.message(ws, message, {
      context: {
        userId: this.#userIds.get(ws) as string,
        storage: this.ctx.storage,
        db: this.#db,
        logger: this.#logger,
        reactiveEndpointsHandler: createReactiveEndpointsHandler(ws, () =>
          this.ctx.getWebSockets(),
        ),
      },
    });
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    this.#logger.info("Web socket closed");
    this.#handler.close(ws);
    await call(
      connectionRouter.disconnect,
      {},
      {
        context: {
          userId: this.#userIds.get(ws) as string,
          storage: this.ctx.storage,
          db: this.#db,
          logger: this.#logger,
          reactiveEndpointsHandler:
            createReactiveEndpointsHandler<AppReactiveEndpoints>(ws, () =>
              this.ctx.getWebSockets(),
            ),
        },
      },
    );
  }

  #migrate() {
    migrate(this.#db, migrations);
  }
}
