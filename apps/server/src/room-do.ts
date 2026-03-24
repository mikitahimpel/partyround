import { DurableObject } from "cloudflare:workers";
import { Layer } from "effect";
import { makeDoSqliteLayer, doMigrations } from "@party-games/db";
import {
  PlayerServiceLive,
  PlayerRepositoryLive,
  GameServiceLive,
  GameRepositoryLive,
  RoleRepositoryLive,
  QuizRepositoryLive,
  makeWsBroadcastLayer,
  getEngineLayer,
  handleConnect,
  handleDisconnect,
  handleWsMessage,
  getInitialState,
} from "./lib/modules/game";
import { runWithLayer } from "./lib/run-effect";

export class RoomDO extends DurableObject {
  #mode: "who-am-i" | "quiz" = "who-am-i";
  #lastActivity = Date.now();

  #resetActivity() {
    this.#lastActivity = Date.now();
    this.ctx.storage.setAlarm(Date.now() + 24 * 60 * 60 * 1000);
  }

  constructor(ctx: DurableObjectState, env: Record<string, unknown>) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      for (const [, , sql] of doMigrations) {
        const statements = sql
          .split(";")
          .map((s) => s.trim())
          .filter((s) => s.length > 0);
        for (const stmt of statements) {
          ctx.storage.sql.exec(`${stmt};`);
        }
      }
      this.#resetActivity();
    });
  }

  #getLayer() {
    const broadcastLayer = makeWsBroadcastLayer(
      () => this.ctx.getWebSockets() as unknown as WebSocket[],
    );

    const dbLayer = makeDoSqliteLayer(this.ctx.storage.sql);

    const repositories = Layer.mergeAll(
      PlayerRepositoryLive,
      GameRepositoryLive,
      RoleRepositoryLive,
      QuizRepositoryLive,
    ).pipe(Layer.provide(dbLayer));

    const engineLayer = getEngineLayer(this.#mode);
    const services = Layer.mergeAll(PlayerServiceLive, GameServiceLive, engineLayer);

    return services.pipe(Layer.provide(repositories), Layer.provideMerge(broadcastLayer));
  }

  async fetch(request: Request): Promise<Response> {
    this.#resetActivity();
    const url = new URL(request.url);

    const mode = url.searchParams.get("mode");
    if (mode === "quiz" || mode === "who-am-i") {
      this.#mode = mode;
    }

    if (request.headers.get("Upgrade") === "websocket") {
      const userId = url.searchParams.get("userId");
      if (!userId) return new Response("Missing userId", { status: 400 });

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.serializeAttachment({ userId });
      this.ctx.acceptWebSocket(server);

      try {
        await runWithLayer(handleConnect(userId), this.#getLayer());
      } catch (e) {
        server.close();
        return new Response(String(e), { status: 403 });
      }

      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname.endsWith("/state")) {
      try {
        const state = await runWithLayer(getInitialState, this.#getLayer());
        return Response.json(state);
      } catch {
        return Response.json({ game: null, players: [], roles: [] });
      }
    }

    return new Response("Not Found", { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    this.#resetActivity();
    if (typeof message !== "string") return;
    const attachment = ws.deserializeAttachment() as { userId?: string };
    const userId = attachment?.userId;
    if (!userId) return;

    try {
      const result = await runWithLayer(handleWsMessage(userId, message), this.#getLayer());
      if (result) ws.send(JSON.stringify(result));
    } catch (e) {
      ws.send(JSON.stringify({ type: "error", code: "INTERNAL_ERROR", message: String(e) }));
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = ws.deserializeAttachment() as { userId?: string };
    const userId = attachment?.userId;
    if (!userId) return;

    try {
      await runWithLayer(handleDisconnect(userId), this.#getLayer());
    } catch {
      /* disconnect errors are non-actionable */
    }
  }

  async webSocketError(_ws: WebSocket, error: unknown): Promise<void> {
    console.error("WebSocket error:", error);
  }

  async alarm(): Promise<void> {
    const sockets = this.ctx.getWebSockets();
    if (sockets.length === 0) {
      await this.ctx.storage.deleteAll();
      return;
    }
    // Still active, reschedule
    this.ctx.storage.setAlarm(Date.now() + 24 * 60 * 60 * 1000);
  }
}
