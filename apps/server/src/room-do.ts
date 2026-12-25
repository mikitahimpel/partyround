import { DurableObject } from "cloudflare:workers";
import { Cause, Effect, Exit, Layer, ManagedRuntime, Option } from "effect";
import { SqliteClient } from "@effect/sql-sqlite-do";
import type { Room } from "@partyround/schema";
import type { Env } from "./env";
import { requireAuth } from "./lib/core";
import { buildWorkerLayer } from "./lib/layers";
import { consumeQuota, RoomService, type AiQuotaState } from "./lib/modules/room";
import {
  connect,
  disconnect,
  fireDueTimers,
  getAdmission,
  IDLE_TIMEOUT_MS,
  receive,
  RoomAlarm,
  RoomConnections,
  RoomStore,
  shouldMarkPlayerDisconnected,
  snapshotFor,
  type RoomOpening,
} from "./lib/modules/game";
import { runWithLayer } from "./lib/run-effect";

type SocketAttachment = { readonly userId: string; readonly connectionId: string };

const AI_QUOTAS = {
  "suggest-roles": { limit: 10, windowMs: 10 * 60 * 1000 },
  "generate-quiz": { limit: 5, windowMs: 10 * 60 * 1000 },
  "quiz-chat": { limit: 20, windowMs: 10 * 60 * 1000 },
} as const;

type AiQuotaAction = keyof typeof AI_QUOTAS;

const readAttachment = (socket: WebSocket): SocketAttachment | undefined =>
  socket.deserializeAttachment() ?? undefined;

const openingFor = (room: Room): RoomOpening => ({ mode: room.mode, settings: room.settings });

const admissionRequestFor = (room: Room) => ({
  ownerId: room.createdBy,
  roomStatus: room.status,
  maxPlayers: room.maxPlayers,
});

export class RoomDO extends DurableObject {
  readonly #env: Env;
  readonly #runtime: ManagedRuntime.ManagedRuntime<
    RoomStore | RoomConnections | RoomAlarm,
    never
  >;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#env = env;
    this.#runtime = ManagedRuntime.make(this.#layer());
  }

  #layer() {
    const sql = SqliteClient.layer({ db: this.ctx.storage.sql });
    const connections = Layer.succeed(RoomConnections, {
      list: () => this.#sockets().flatMap((socket) => this.#connectionOf(socket)),
    });
    const alarm = Layer.succeed(RoomAlarm, {
      scheduleAt: (at: number) => void this.ctx.storage.setAlarm(at),
    });
    return Layer.mergeAll(RoomStore.layer.pipe(Layer.provide(sql)), connections, alarm);
  }

  #sockets() {
    return this.ctx.getWebSockets() as unknown as WebSocket[];
  }

  #connectionOf(socket: WebSocket) {
    const attachment = readAttachment(socket);
    if (!attachment || socket.readyState !== WebSocket.OPEN) return [];
    return [
      {
        playerId: attachment.userId,
        connectionId: attachment.connectionId,
        send: (message: string) => socket.send(message),
      },
    ];
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/internal/ai-quota/")) {
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
      this.ctx.storage.setAlarm(Date.now() + IDLE_TIMEOUT_MS);
      return this.#consumeAiQuota(url);
    }

    const room = await this.#getRoom(url);
    if (room instanceof Response) return room;

    if (request.headers.get("Upgrade") === "websocket") return this.#acceptSocket(request, url, room);
    if (url.pathname.endsWith("/admission")) return this.#admission(room);
    if (url.pathname.endsWith("/state")) return this.#state(request, url, room);
    return new Response("Not Found", { status: 404 });
  }

  async #acceptSocket(request: Request, url: URL, room: Room): Promise<Response> {
    const user = await this.#authenticate(request, url);
    if (user instanceof Response) return user;

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const attachment: SocketAttachment = { userId: user.id, connectionId: crypto.randomUUID() };
    server.serializeAttachment(attachment);
    this.ctx.acceptWebSocket(server);

    const arrival = { playerId: user.id, name: user.name, ...admissionRequestFor(room) };
    const exit = await this.#runtime.runPromiseExit(connect(openingFor(room), arrival));
    if (Exit.isFailure(exit)) {
      server.close(1008, "Not admitted");
      return new Response(Cause.pretty(exit.cause), { status: 403 });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async #admission(room: Room): Promise<Response> {
    const exit = await this.#runtime.runPromiseExit(
      getAdmission(openingFor(room), admissionRequestFor(room)),
    );
    if (Exit.isFailure(exit)) {
      return Response.json({ allowed: false, error: Cause.pretty(exit.cause) }, { status: 500 });
    }
    return Response.json(exit.value, { status: exit.value.allowed ? 200 : 409 });
  }

  async #state(request: Request, url: URL, room: Room): Promise<Response> {
    const user = await this.#authenticate(request, url);
    if (user instanceof Response) return user;
    const exit = await this.#runtime.runPromiseExit(snapshotFor(user.id, room.createdBy));
    if (Exit.isFailure(exit)) return new Response("Room has not opened", { status: 404 });
    return Option.match(exit.value, {
      onNone: () => new Response("Forbidden", { status: 403 }),
      onSome: (snapshot) =>
        new Response(snapshot, { headers: { "Content-Type": "application/json" } }),
    });
  }

  async #getRoom(url: URL): Promise<Room | Response> {
    const match = /^\/ws\/room\/([^/]+)/.exec(url.pathname);
    const roomCode = match?.[1] ? decodeURIComponent(match[1]) : null;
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
    if (typeof message !== "string") return;
    const attachment = readAttachment(ws);
    if (!attachment) return;

    const exit = await this.#runtime.runPromiseExit(receive(attachment.userId, message));
    if (Exit.isFailure(exit)) {
      console.error("Room message failed:", Cause.pretty(exit.cause));
      return;
    }
    Option.map(exit.value, (reply) => ws.send(reply));
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = readAttachment(ws);
    if (!attachment) return;

    const openConnections = this.#sockets().flatMap((socket) => this.#connectionOf(socket));
    const lastConnection = shouldMarkPlayerDisconnected({
      playerId: attachment.userId,
      closingConnectionId: attachment.connectionId,
      openConnections,
    });
    if (!lastConnection) return;

    await this.#runtime.runPromiseExit(disconnect(attachment.userId));
  }

  async webSocketError(_ws: WebSocket, error: unknown): Promise<void> {
    console.error("WebSocket error:", error);
  }

  async alarm(): Promise<void> {
    const exit = await this.#runtime.runPromiseExit(fireDueTimers());
    const fired = Exit.isSuccess(exit) ? exit.value : 0;
    if (fired > 0) return;
    if (this.#sockets().length === 0) {
      await this.ctx.storage.deleteAll();
      return;
    }
    this.ctx.storage.setAlarm(Date.now() + IDLE_TIMEOUT_MS);
  }
}
