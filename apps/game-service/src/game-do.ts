import { call } from "@orpc/server";
import { experimental_RPCHandler as RPCHandler } from "@orpc/server/websocket";
import { experimental_HibernationPlugin as HibernationPlugin } from "@orpc/server/hibernation";
import { DurableObject } from "cloudflare:workers";
import { migrate } from "drizzle-orm/durable-sqlite/migrator";
import { appRouter } from "./app-router";
import { ConnectionNotAllowedError, connectionRouter } from "./modules/connection";
import { createReactiveEndpointsHandler } from "./infra/orpc";
import { AppReactiveEndpoints } from "./infra/orpc";
import { extractUserIdFromUrl } from "./common/url-utils";
import migrations from "../drizzle/migrations";
import { buildDatabase, CoreDatabase } from "./infra/db/db";
import { buildLogger } from "./infra/logger";
import {
  createUserIdAttachment,
  extractUserIdFromAttachment,
} from "./infra/connection";

export class GameDO extends DurableObject {
  #logger = buildLogger();
  #handler = new RPCHandler(appRouter, {
    plugins: [new HibernationPlugin()],
  });
  #db: CoreDatabase;

  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env);
    this.#db = buildDatabase({ storage: ctx.storage });
    ctx.blockConcurrencyWhile(async () => {
      await this.#migrate();
    });
  }

  async fetch(request: Request) {
    this.#logger.info("Incoming request in Game DO", { url: request.url });
    if (request.headers.get("Upgrade") !== "websocket") {
      this.#logger.warn("Upgrade header is not websocket in Game DO", {
        url: request.url,
      });
      return new Response("Expected WebSocket", { status: 400 });
    }
    this.#logger.info("Processing request in Game DO");
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const userId = extractUserIdFromUrl(request.url);
    server.serializeAttachment(
      createUserIdAttachment(server.deserializeAttachment(), userId),
    );
    this.ctx.acceptWebSocket(server);
    
    try {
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
      this.#logger.info("Connection completed in GameDO");
      return new Response(null, {
        status: 101,
        webSocket: client,
      });
    } catch (error) {
      this.#logger.error("Connection failed", { error });
      server.close();
      if (error instanceof ConnectionNotAllowedError) {
        return new Response(error.message, { 
          status: 403 
        });
      }
      return new Response("Internal server error", { status: 500 });
    }
  }

  async webSocketMessage(
    ws: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    await this.#handler.message(ws, message, {
      context: {
        userId: extractUserIdFromAttachment(ws.deserializeAttachment()),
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
    await call(
      connectionRouter.disconnect,
      {},
      {
        context: {
          userId: extractUserIdFromAttachment(ws.deserializeAttachment()),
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
    this.#handler.close(ws);
    this.#logger.info("Web socket closed");
  }

  webSocketError(ws: WebSocket, error: unknown): void | Promise<void> {
    this.#logger.error("Web socket error", { error });
  }

  async #migrate() {
    this.#logger.info("Migrating database");
    await migrate(this.#db, migrations);
    this.#logger.info("Database migrated");
  }
}
