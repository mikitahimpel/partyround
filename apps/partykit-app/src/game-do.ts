import { call, EventPublisher } from "@orpc/server";
import { experimental_RPCHandler as RPCHandler } from "@orpc/server/websocket";
import { DurableObject } from "cloudflare:workers";
import { appRouter } from "./app.router";
import { AppGlobalEvents } from "./common/orpc";

export class GameDO extends DurableObject {
  private logger = console;
  private eventPublisher = new EventPublisher<AppGlobalEvents>();
  private handler = new RPCHandler(appRouter);
  private userIds = new Map<WebSocket, string>();

  async fetch(request: Request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 400 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    const userId = request.url?.split("?userId=")[1] as string;
    this.userIds.set(server, userId);
    this.handler.upgrade(server, {
      context: {
        userId,
        storage: this.ctx.storage,
        logger: this.logger,
        eventPublisher: this.eventPublisher,
      },
    });

    server.addEventListener(
      "close",
      () => {
        call(
          appRouter.connection.disconnect,
          {},
          {
            context: {
              userId,
              storage: this.ctx.storage,
              logger: this.logger,
              eventPublisher: this.eventPublisher,
            },
          },
        );
      },
      { once: true },
    );

    await call(
      appRouter.connection.connect,
      {},
      {
        context: {
          userId,
          storage: this.ctx.storage,
          logger: this.logger,
          eventPublisher: this.eventPublisher,
        },
      },
    );

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }
}
