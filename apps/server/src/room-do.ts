import { DurableObject } from "cloudflare:workers";
import { Effect, Layer } from "effect";
import { makeD1Layer, makeDoSqliteLayer, doMigrations } from "@partyround/db";
import type { GameModeId, Room } from "@partyround/schema";
import type { Env } from "./env";
import { requireAuth } from "./lib/core";
import { buildWorkerLayer } from "./lib/layers";
import { consumeQuota, RoomService, type AiQuotaState } from "./lib/modules/room";
import { GameRepositoryLive } from "./lib/modules/game/game-repository";
import { GameServiceLive } from "./lib/modules/game/game-service";
import { getEngineLayer } from "./lib/modules/game/engine/registry";
import { getInitialStateForUser } from "./lib/modules/game/state-routes";
import {
  authorizeStateAccess,
  getRoomAdmission,
  handleConnect,
  handleDisconnect,
  handleWsMessage,
  shouldMarkPlayerDisconnected,
  type RoomSocketAttachment,
} from "./lib/modules/game/ws-handler";
import { makeWsBroadcastLayer } from "./lib/modules/game/ws-broadcast";
import { PlayerRepositoryLive } from "./lib/modules/game/player-repository";
import { PlayerServiceLive } from "./lib/modules/game/player-service";
import { QuizRepositoryLive } from "./lib/modules/game/quiz-repository";
import { RoleRepositoryLive } from "./lib/modules/game/role-repository";
import { UserNameLookupLive, UserRepositoryLive } from "./lib/modules/user";
import { runWithLayer } from "./lib/run-effect";

type RoomMetadata = {
  readonly mode: GameModeId;
  readonly createdBy: string;
  readonly status: Room["status"];
  readonly maxPlayers: number;
};

const AI_QUOTAS = {
  "suggest-roles": { limit: 10, windowMs: 10 * 60 * 1000 },
  "generate-quiz": { limit: 5, windowMs: 10 * 60 * 1000 },
  "quiz-chat": { limit: 20, windowMs: 10 * 60 * 1000 },
} as const;

type AiQuotaAction = keyof typeof AI_QUOTAS;

export class RoomDO extends DurableObject {
  #mode: GameModeId = "who-am-i";
  readonly #env: Env;

  #resetActivity() {
    this.ctx.storage.setAlarm(Date.now() + 24 * 60 * 60 * 1000);
  }

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#env = env;
    ctx.blockConcurrencyWhile(async () => {
      for (const [, , sql] of doMigrations) {
        const statements = sql
          .split(";")
          .map((s) => s.trim())
          .filter((s) => s.length > 0);
        for (const stmt of statements) {
          try {
            ctx.storage.sql.exec(`${stmt};`);
          } catch (error) {
            const isAlreadyAppliedAddColumn =
              stmt.startsWith("ALTER TABLE") &&
              stmt.includes("ADD COLUMN") &&
              String(error).toLowerCase().includes("duplicate column name");
            if (!isAlreadyAppliedAddColumn) throw error;
          }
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
    const d1Layer = makeD1Layer(this.#env.DB);

    const repositories = Layer.mergeAll(
      PlayerRepositoryLive,
      GameRepositoryLive,
      RoleRepositoryLive,
      QuizRepositoryLive,
    ).pipe(Layer.provide(dbLayer));

    const userRepository = UserRepositoryLive.pipe(Layer.provide(d1Layer));
    const nameLookupLayer = UserNameLookupLive.pipe(Layer.provide(userRepository));

    const services = Layer.mergeAll(PlayerServiceLive, GameServiceLive).pipe(
      Layer.provide(Layer.mergeAll(repositories, nameLookupLayer)),
    );
    const engineLayer = getEngineLayer(this.#mode).pipe(
      Layer.provide(Layer.mergeAll(services, repositories, broadcastLayer)),
    );

    return Layer.mergeAll(services, repositories, broadcastLayer, engineLayer, nameLookupLayer);
  }

  async fetch(request: Request): Promise<Response> {
    this.#resetActivity();
    const url = new URL(request.url);

    if (url.pathname.startsWith("/internal/ai-quota/")) {
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
      return this.#consumeAiQuota(url);
    }

    const roomMetadata = await this.#getRoomMetadata(url);
    if (roomMetadata instanceof Response) return roomMetadata;
    this.#mode = roomMetadata.mode;

    if (request.headers.get("Upgrade") === "websocket") {
      const authResult = await this.#authenticate(request, url);
      if (authResult instanceof Response) return authResult;
      const userId = authResult.id;

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      const connectionId = crypto.randomUUID();
      server.serializeAttachment({
        userId,
        connectionId,
        roomOwnerId: roomMetadata.createdBy,
        mode: roomMetadata.mode,
      });
      this.ctx.acceptWebSocket(server);

      try {
        await runWithLayer(
          handleConnect(userId, roomMetadata.createdBy, {
            roomStatus: roomMetadata.status,
            maxPlayers: roomMetadata.maxPlayers,
            roomOwnerId: roomMetadata.createdBy,
            displayName: authResult.name,
          }),
          this.#getLayer(),
        );
      } catch (e) {
        server.close();
        return new Response(String(e), { status: 403 });
      }

      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname.endsWith("/admission")) {
      try {
        const admission = await runWithLayer(
          getRoomAdmission({
            roomStatus: roomMetadata.status,
            maxPlayers: roomMetadata.maxPlayers,
            roomOwnerId: roomMetadata.createdBy,
          }),
          this.#getLayer(),
        );
        return Response.json(admission, { status: admission.allowed ? 200 : 409 });
      } catch (e) {
        return Response.json({ allowed: false, error: String(e) }, { status: 500 });
      }
    }

    if (url.pathname.endsWith("/state")) {
      const authResult = await this.#authenticate(request, url);
      if (authResult instanceof Response) return authResult;
      const userId = authResult.id;
      const layer = this.#getLayer();

      try {
        await runWithLayer(authorizeStateAccess(userId, roomMetadata.createdBy), layer);
      } catch {
        return new Response("Forbidden", { status: 403 });
      }

      try {
        const state = await runWithLayer(getInitialStateForUser(userId), layer);
        return Response.json(state);
      } catch {
        return Response.json({
          game: null,
          players: [],
          roles: [],
          questions: [],
          answers: [],
          teams: [],
        });
      }
    }

    return new Response("Not Found", { status: 404 });
  }

  async #getRoomMetadata(url: URL): Promise<RoomMetadata | Response> {
    const roomCode = this.#getRoomCode(url);
    if (!roomCode) return new Response("Not Found", { status: 404 });

    try {
      return await runWithLayer(
        Effect.flatMap(RoomService, (service) => service.getByCode(roomCode)),
        buildWorkerLayer(this.#env),
      );
    } catch {
      return new Response("Room not found", { status: 404 });
    }
  }

  #getRoomCode(url: URL): string | null {
    const match = /^\/ws\/room\/([^/]+)/.exec(url.pathname);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  }

  async #authenticate(
    request: Request,
    url: URL,
  ): Promise<{ readonly id: string; readonly name: string } | Response> {
    const requestedUserId = url.searchParams.get("userId");
    const token = url.searchParams.get("token");
    const headers = new Headers(request.headers);

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    try {
      const user = await runWithLayer(requireAuth(headers), buildWorkerLayer(this.#env));
      if (requestedUserId && requestedUserId !== user.id) {
        return new Response("Authenticated user mismatch", { status: 403 });
      }
      return { id: user.id, name: user.name };
    } catch {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  async #consumeAiQuota(url: URL): Promise<Response> {
    const action = url.pathname.split("/internal/ai-quota/")[1] as AiQuotaAction | undefined;
    if (!action || !(action in AI_QUOTAS)) {
      return new Response("Not Found", { status: 404 });
    }

    const now = Date.now();
    const config = AI_QUOTAS[action];
    const key = `ai-quota:${action}`;
    const current = await this.ctx.storage.get<AiQuotaState>(key);
    const decision = consumeQuota(current, config, now);

    if (!decision.allowed) {
      const { retryAfterSeconds } = decision;
      return Response.json(
        { error: "Too many AI requests", retryAfterSeconds },
        { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
      );
    }

    await this.ctx.storage.put(key, decision.state);
    return new Response(null, { status: 204 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    this.#resetActivity();
    if (typeof message !== "string") return;
    const attachment = ws.deserializeAttachment() as {
      userId?: string;
      connectionId?: string;
      roomOwnerId?: string;
      mode?: GameModeId;
    };
    const userId = attachment?.userId;
    if (!userId) return;
    if (attachment.mode) this.#mode = attachment.mode;

    try {
      const result = await runWithLayer(
        handleWsMessage(userId, message, attachment.roomOwnerId),
        this.#getLayer(),
      );
      if (result) ws.send(JSON.stringify(result));
    } catch (e) {
      ws.send(JSON.stringify({ type: "error", code: "INTERNAL_ERROR", message: String(e) }));
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = ws.deserializeAttachment() as RoomSocketAttachment;
    const userId = attachment?.userId;
    if (!userId) return;

    const openConnections = (this.ctx.getWebSockets() as unknown as WebSocket[]).map((socket) =>
      socket.deserializeAttachment(),
    ) as RoomSocketAttachment[];
    if (
      !shouldMarkPlayerDisconnected({
        userId,
        closingConnectionId: attachment.connectionId,
        openConnections,
      })
    ) {
      return;
    }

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
