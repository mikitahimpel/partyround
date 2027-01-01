import { DurableObject } from "cloudflare:workers";
import { Cause, Effect, Exit, Layer, ManagedRuntime, Option, Scheduler, Schema } from "effect";
import { SyncSchedulerLive, syncScheduler } from "./lib/runtime/sync-scheduler";
import { DISPLAY_REVOKED_CLOSE_CODE } from "@partyround/game-sdk";
import { SqliteClient } from "@effect/sql-sqlite-do";
import type { Room } from "@partyround/schema";
import type { Env } from "./env";
import { requireAuth } from "./lib/core";
import { buildAnswerJudgeLayer, buildWorkerLayer } from "./lib/layers";
import { DisplayService } from "@partyround/server-display";
import { recordHostArrival } from "./lib/core/host-arrival";
import {
  AnswerJudge,
  consumeQuota,
  RoomService,
  type AiQuotaState,
} from "@partyround/server-room-contract";
import type { JudgeRequest, JudgeVerdict } from "@partyround/game-sdk";
import {
  connect,
  connectDisplay,
  loadPack,
  switchGame,
  disconnect,
  DISPLAY_REVOKED_MESSAGE,
  fireDueTimers,
  getAdmission,
  IDLE_TIMEOUT_MS,
  isDisplay,
  judgeWaitingAnswers,
  readAttachment,
  receive,
  RoomAlarm,
  RoomConnections,
  RoomStore,
  shouldMarkPlayerDisconnected,
  steer,
  viewerOf,
  type RoomOpening,
  type SocketAttachment,
} from "@partyround/server-room";
import { RoomSetupRequest } from "@partyround/server-room-contract";
import { HOST_STEP_PATH } from "./lib/platform/room/room-gateway";
import { runWithLayer } from "./lib/run-effect";

const DISPLAY_SOCKET_SUFFIX = "/display";
const DISPLAY_REVOCATION_PATH = /^\/internal\/displays\/([^/]+)\/revoke$/;
const ROOM_SETUP_PATH = /^\/internal\/room-setup\/(load-pack|switch)$/;
const CONFLICT = 409;
const FORBIDDEN = 403;
const BAD_REQUEST = 400;
const SERVER_ERROR = 500;
const NO_CONTENT = 204;
const HEARTBEAT_PING = "ping";
const HEARTBEAT_PONG = "pong";

const AI_QUOTAS = {
  "suggest-roles": { limit: 10, windowMs: 10 * 60 * 1000 },
  "generate-quiz": { limit: 5, windowMs: 10 * 60 * 1000 },
  "quiz-chat": { limit: 20, windowMs: 10 * 60 * 1000 },
  // A few questions and a handful of revisions per pack, two or three packs in ten minutes.
  "pack-interview": { limit: 30, windowMs: 10 * 60 * 1000 },
  // Enough to illustrate a full 50-question quiz in one go, not enough to run a picture farm.
  "generate-image": { limit: 60, windowMs: 10 * 60 * 1000 },
  // A typed answer that matches no accepted spelling: a busy Board game asks a few a minute.
  "judge-answer": { limit: 120, windowMs: 10 * 60 * 1000 },
} as const;

type AiQuotaAction = keyof typeof AI_QUOTAS;

const attachmentOf = (socket: WebSocket) => readAttachment(socket.deserializeAttachment());

const attach = (socket: WebSocket, attachment: SocketAttachment) => {
  socket.serializeAttachment(attachment);
};

// Sent by the worker once it has checked the TV: the room's owner steering it.
const HostStepRequest = Schema.Struct({
  roomCode: Schema.String,
  hostId: Schema.String,
  step: Schema.Unknown,
});

const openingFor = (room: Room): RoomOpening => ({ mode: room.mode, settings: room.settings });

const admissionRequestFor = (room: Room) => ({
  ownerId: room.createdBy,
  roomStatus: room.status,
  maxPlayers: room.maxPlayers,
});

export class RoomDO extends DurableObject {
  readonly #env: Env;
  readonly #runtime: ManagedRuntime.ManagedRuntime<
    RoomStore | RoomConnections | RoomAlarm | AnswerJudge,
    never
  >;
  // The judge's calls in this room, so the same answer typed again costs no model call.
  readonly #verdicts = new Map<string, JudgeVerdict>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#env = env;
    this.#runtime = ManagedRuntime.make(this.#layer());
    // Answered by the runtime without waking the object: client heartbeats stay free.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(HEARTBEAT_PING, HEARTBEAT_PONG));
  }

  #layer() {
    const sql = SqliteClient.layer({ db: this.ctx.storage.sql });
    const connections = Layer.succeed(RoomConnections, {
      list: () => this.#sockets().flatMap((socket) => this.#connectionOf(socket)),
    });
    const alarm = Layer.succeed(RoomAlarm, {
      scheduleAt: (at: number) => void this.ctx.storage.setAlarm(at),
    });
    const judge = Layer.succeed(AnswerJudge, {
      judge: (request, ownerId) => Effect.promise(() => this.#judge(request, ownerId)),
    });
    const store = RoomStore.layer.pipe(Layer.provide(sql));
    return Layer.mergeAll(store, connections, alarm, judge).pipe(
      Layer.provideMerge(SyncSchedulerLive),
    );
  }

  // The judge reaches the AI and the owner's quota through the worker's services, as the
  // display checks do; it never fails, so a broken run still reads as "unsure".
  async #judge(request: JudgeRequest, ownerId: string): Promise<JudgeVerdict> {
    const verdict = AnswerJudge.use((judge) => judge.judge(request, ownerId)).pipe(
      Effect.provide(buildAnswerJudgeLayer(this.#env, this.#verdicts)),
      Effect.provideService(Scheduler.Scheduler, syncScheduler),
    );
    const exit = await Effect.runPromiseExit(verdict);
    return Exit.isSuccess(exit) ? exit.value : "unsure";
  }

  #sockets() {
    return this.ctx.getWebSockets() as unknown as WebSocket[];
  }

  #connectionOf(socket: WebSocket) {
    const attachment = attachmentOf(socket);
    if (Option.isNone(attachment) || socket.readyState !== WebSocket.OPEN) return [];
    return [
      {
        viewer: viewerOf(attachment.value),
        connectionId: attachment.value.connectionId,
        send: (message: string) => socket.send(message),
      },
    ];
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    const revocation = DISPLAY_REVOCATION_PATH.exec(url.pathname);
    if (revocation) return this.#revokeDisplay(request, decodeURIComponent(revocation[1]!));

    const setup = ROOM_SETUP_PATH.exec(url.pathname);
    if (setup) return this.#setUpRoom(request, setup[1] === "switch");

    if (url.pathname === HOST_STEP_PATH) return this.#takeHostStep(request);

    if (url.pathname.startsWith("/internal/ai-quota/")) {
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
      this.ctx.storage.setAlarm(Date.now() + IDLE_TIMEOUT_MS);
      return this.#consumeAiQuota(url);
    }

    const room = await this.#getRoom(url);
    if (room instanceof Response) return room;

    const upgrade = request.headers.get("Upgrade") === "websocket";
    if (upgrade && url.pathname.endsWith(DISPLAY_SOCKET_SUFFIX))
      return this.#acceptDisplay(url, room);
    if (upgrade) return this.#acceptSocket(request, url, room);
    if (url.pathname.endsWith("/admission")) return this.#admission(room);
    return new Response("Not Found", { status: 404 });
  }

  async #acceptSocket(request: Request, url: URL, room: Room): Promise<Response> {
    const user = await this.#authenticate(request, url);
    if (user instanceof Response) return user;

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    attach(server, { _tag: "Player", userId: user.id, connectionId: crypto.randomUUID() });
    this.ctx.acceptWebSocket(server);

    const arrival = { playerId: user.id, name: user.name, ...admissionRequestFor(room) };
    const exit = await this.#runtime.runPromiseExit(connect(openingFor(room), arrival));
    if (Exit.isFailure(exit)) {
      server.close(1008, "Not admitted");
      return new Response(Cause.pretty(exit.cause), { status: 403 });
    }
    this.ctx.waitUntil(this.#recordArrival(room, user.id));
    return new Response(null, { status: 101, webSocket: client });
  }

  // A host opening their own room moves the TVs linked to their account to it. A failure only
  // leaves those TVs where they were, so it never holds up the connection, but it is reported:
  // a TV that does not follow is otherwise a silent bug.
  async #recordArrival(room: Room, userId: string): Promise<void> {
    const exit = await Effect.runPromiseExit(
      recordHostArrival(room, userId).pipe(
        Effect.provide(buildWorkerLayer(this.#env)),
        Effect.provideService(Scheduler.Scheduler, syncScheduler),
      ),
    );
    if (Exit.isFailure(exit)) {
      console.error(
        `Recording room ${room.code} as its host's open room failed:`,
        Cause.pretty(exit.cause),
      );
    }
  }

  // Browsers cannot set headers on a WebSocket handshake, so the display's id and token come in
  // the query string, like the player's token.
  async #acceptDisplay(url: URL, room: Room): Promise<Response> {
    const displayId = url.searchParams.get("displayId") ?? "";
    const token = url.searchParams.get("token") ?? "";
    const authorized = await this.#authorizeDisplay(room.code, displayId, token);
    if (!authorized) return new Response("Display not paired to this room", { status: 403 });

    const exit = await this.#runtime.runPromiseExit(connectDisplay(openingFor(room)));
    if (Exit.isFailure(exit)) return new Response(Cause.pretty(exit.cause), { status: 500 });

    const [client, server] = Object.values(new WebSocketPair());
    attach(server, { _tag: "Display", displayId, connectionId: crypto.randomUUID() });
    this.ctx.acceptWebSocket(server);
    server.send(exit.value);
    return new Response(null, { status: 101, webSocket: client });
  }

  async #authorizeDisplay(roomCode: string, displayId: string, token: string) {
    const authorize = DisplayService.use((displays) =>
      displays.authorize(roomCode, displayId, token),
    );
    const exit = await Effect.runPromiseExit(
      authorize.pipe(
        Effect.provide(buildWorkerLayer(this.#env)),
        Effect.provideService(Scheduler.Scheduler, syncScheduler),
      ),
    );
    return Exit.isSuccess(exit);
  }

  #revokeDisplay(request: Request, displayId: string): Response {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const sockets = this.#sockets().filter((socket) => isDisplay(attachmentOf(socket), displayId));
    for (const socket of sockets) {
      socket.send(DISPLAY_REVOKED_MESSAGE);
      socket.close(DISPLAY_REVOKED_CLOSE_CODE, "Display revoked");
    }
    return new Response(null, { status: 204 });
  }

  async #setUpRoom(request: Request, switching: boolean): Promise<Response> {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const body = await request.json().catch(() => null);
    const decoded = Schema.decodeUnknownExit(RoomSetupRequest)(body);
    if (Exit.isFailure(decoded)) {
      return Response.json({ message: Cause.pretty(decoded.cause) }, { status: BAD_REQUEST });
    }
    const run = switching ? switchGame(decoded.value) : loadPack(decoded.value);
    const exit = await this.#runtime.runPromiseExit(run);
    if (Exit.isSuccess(exit)) return new Response(null, { status: NO_CONTENT });
    const refused = Cause.findErrorOption(exit.cause);
    if (Option.isSome(refused) && refused.value._tag === "PackRefused") {
      return Response.json({ message: refused.value.message }, { status: CONFLICT });
    }
    return Response.json({ message: Cause.pretty(exit.cause) }, { status: SERVER_ERROR });
  }

  // The worker has checked the TV already; the room checks once more that the step comes from
  // its owner, so nothing else reaching this path can act as the host.
  async #takeHostStep(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const body = await request.json().catch(() => null);
    const decoded = Schema.decodeUnknownExit(HostStepRequest)(body);
    if (Exit.isFailure(decoded)) {
      return Response.json({ message: Cause.pretty(decoded.cause) }, { status: BAD_REQUEST });
    }
    const { roomCode, hostId, step } = decoded.value;
    const room = await this.#roomByCode(roomCode);
    if (room instanceof Response) return room;
    if (room.createdBy !== hostId)
      return new Response("Not the room's host", { status: FORBIDDEN });
    const exit = await this.#runtime.runPromiseExit(steer(hostId, step));
    if (Exit.isFailure(exit)) {
      // A step the game's codec cannot read is the sender's mistake, not the room's refusal.
      const failure = Cause.findErrorOption(exit.cause);
      if (Option.isSome(failure) && failure.value._tag === "ProtocolError") {
        return Response.json({ message: failure.value.message }, { status: BAD_REQUEST });
      }
      return Response.json({ message: Cause.pretty(exit.cause) }, { status: SERVER_ERROR });
    }
    return Option.match(exit.value, {
      onNone: () => new Response(null, { status: NO_CONTENT }),
      onSome: ({ reason, message }) => Response.json({ reason, message }, { status: CONFLICT }),
    });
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

  async #getRoom(url: URL): Promise<Room | Response> {
    const match = /^\/ws\/room\/([^/]+)/.exec(url.pathname);
    const roomCode = match?.[1] ? decodeURIComponent(match[1]) : null;
    if (!roomCode) return new Response("Not Found", { status: 404 });
    return this.#roomByCode(roomCode);
  }

  async #roomByCode(roomCode: string): Promise<Room | Response> {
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
    const attachment = attachmentOf(ws);
    if (Option.isNone(attachment) || attachment.value._tag !== "Player") return;

    const exit = await this.#runtime.runPromiseExit(receive(attachment.value.userId, message));
    if (Exit.isFailure(exit)) {
      console.error("Room message failed:", Cause.pretty(exit.cause));
      return;
    }
    Option.map(exit.value, (reply) => ws.send(reply));
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = attachmentOf(ws);
    if (Option.isNone(attachment) || attachment.value._tag !== "Player") return;
    const { userId, connectionId } = attachment.value;

    const openConnections = this.#sockets().flatMap((socket) => this.#connectionOf(socket));
    const lastConnection = shouldMarkPlayerDisconnected({
      playerId: userId,
      closingConnectionId: connectionId,
      openConnections,
    });
    if (!lastConnection) return;

    await this.#runtime.runPromiseExit(disconnect(userId));
  }

  async webSocketError(_ws: WebSocket, error: unknown): Promise<void> {
    console.error("WebSocket error:", error);
  }

  async alarm(): Promise<void> {
    const exit = await this.#runtime.runPromiseExit(fireDueTimers());
    const fired = Exit.isSuccess(exit) ? exit.value : 0;
    const judged = await this.#runtime.runPromiseExit(judgeWaitingAnswers());
    if (fired > 0 || (Exit.isSuccess(judged) && judged.value > 0)) return;
    if (this.#sockets().length === 0) {
      await this.ctx.storage.deleteAll();
      return;
    }
    this.ctx.storage.setAlarm(Date.now() + IDLE_TIMEOUT_MS);
  }
}
