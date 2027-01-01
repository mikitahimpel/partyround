import { DurableObject } from "cloudflare:workers";
import { Cause, Effect, Exit, Layer, ManagedRuntime, Option, Scheduler, Schema } from "effect";
import { SyncSchedulerLive, syncScheduler } from "./lib/runtime/sync-scheduler";
import { DISPLAY_REVOKED_CLOSE_CODE } from "@partyround/game-sdk";
import { SqliteClient } from "@effect/sql-sqlite-do";
import { rulebookFor } from "@partyround/games";
import type { Room } from "@partyround/schema";
import type { Env } from "./env";
import { requireAuth } from "./lib/core";
import { buildWorkerLayer } from "./lib/layers";
import { DisplayService } from "@partyround/server-display";
import { recordHostArrival } from "./lib/core/host-arrival";
import {
  consumeQuota,
  RoomService,
  SessionService,
  type AiQuotaState,
} from "@partyround/server-room-contract";
import type { RoomPhase } from "@partyround/game-sdk";
import {
  connect,
  announceChange,
  connectDisplay,
  currentPhase,
  endSession,
  loadPack,
  startSession,
  disconnect,
  DISPLAY_REVOKED_MESSAGE,
  fireDueTimers,
  forgetGames,
  getAdmission,
  receiveRoomAction,
  IDLE_TIMEOUT_MS,
  isDisplay,
  readAttachment,
  receive,
  RoomAlarm,
  RoomResults,
  type FinalScore,
  RoomConnections,
  RoomStore,
  PackRefused,
  RoomStoreError,
  shouldMarkPlayerDisconnected,
  steer,
  versionOf,
  viewerOf,
  type RoomOpening,
  type SocketAttachment,
} from "@partyround/server-room";
import { EndSessionRequest, RoomSetupRequest } from "@partyround/server-room-contract";
import { ANNOUNCE_PATH, HOST_STEP_PATH } from "./lib/platform/room/room-gateway";
import { runWithLayer } from "./lib/run-effect";
import { statusToSave, statusWhenEmptied } from "./lib/platform/room/room-status";

// Kept in the object's storage for the saved rooms list: the room it serves (its record holds
// no code) and whether a game has started in it since it last emptied.
const ROOM_CODE_KEY = "savedStatus:roomCode";
const PLAYED_KEY = "savedStatus:played";

const DISPLAY_SOCKET_SUFFIX = "/display";
const DISPLAY_REVOCATION_PATH = /^\/internal\/displays\/([^/]+)\/revoke$/;
const ROOM_SETUP_PATH = /^\/internal\/room-setup\/(load-pack|start|end)$/;
const CONFLICT = 409;
const FORBIDDEN = 403;
const BAD_REQUEST = 400;
const SERVER_ERROR = 500;
const NO_CONTENT = 204;
// A display that opens with the room's code alone, not a pairing; it shows what the room's TV
// shows and answers nothing.
const CODE_DISPLAY_PREFIX = "room-code:";
const FIRST_PROTOCOL_VERSION = 1;
const HEARTBEAT_PING = "ping";
const HEARTBEAT_PONG = "pong";

const AI_QUOTAS = {
  "suggest-roles": { limit: 10, windowMs: 10 * 60 * 1000 },
  // The room's New quiz sheet asks in parts of four questions, so a 12-question quiz is three.
  "generate-quiz": { limit: 20, windowMs: 10 * 60 * 1000 },
  "quiz-chat": { limit: 20, windowMs: 10 * 60 * 1000 },
  // A few questions and a handful of revisions per pack, two or three packs in ten minutes.
  "pack-interview": { limit: 30, windowMs: 10 * 60 * 1000 },
  // Enough to illustrate a full 50-question quiz in one go, not enough to run a picture farm.
  "generate-image": { limit: 60, windowMs: 10 * 60 * 1000 },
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

type SetupAction = "load-pack" | "start" | "end";

const decodeSetup = Schema.decodeUnknownExit(RoomSetupRequest);
const decodeEnd = Schema.decodeUnknownExit(EndSessionRequest);

// The room's setup step for an internal request the worker sent, once its body decodes.
type RoomSetup = Effect.Effect<
  void,
  PackRefused | RoomStoreError,
  RoomStore | RoomConnections | RoomAlarm | RoomResults
>;

const setupOf = (action: SetupAction, body: unknown) => {
  if (action === "end") {
    return Exit.map(decodeEnd(body), (request): RoomSetup => endSession(request.opening));
  }
  if (action === "start") {
    return Exit.map(decodeSetup(body), (request): RoomSetup => startSession(request));
  }
  return Exit.map(decodeSetup(body), (request): RoomSetup => loadPack(request));
};

// A client asks for the room's protocol with `?v=2`; anything else, or nothing, is protocol 1.
const protocolVersionOf = (url: URL) => {
  const asked = Number(url.searchParams.get("v"));
  return Number.isInteger(asked) && asked > FIRST_PROTOCOL_VERSION ? asked : FIRST_PROTOCOL_VERSION;
};

const openingFor = (room: Room): RoomOpening => ({ mode: room.mode, settings: room.settings });

// A room plays games of different sizes: it seats no more than the game on the table does.
const admissionRequestFor = (room: Room) => ({
  ownerId: room.createdBy,
  roomStatus: room.status,
  maxPlayers: Math.min(room.maxPlayers, rulebookFor(room.mode).players.max),
});

export class RoomDO extends DurableObject {
  readonly #env: Env;
  readonly #runtime: ManagedRuntime.ManagedRuntime<
    RoomStore | RoomConnections | RoomAlarm | RoomResults,
    never
  >;
  // The phase last written to the room's row, so only a change of phase reaches the database.
  #syncedPhase: RoomPhase | undefined;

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
    const results = Layer.succeed(RoomResults, {
      record: (scores: ReadonlyArray<FinalScore>) =>
        Effect.promise(() => this.#recordScores(scores)),
    });
    const store = RoomStore.layer.pipe(Layer.provide(sql));
    return Layer.mergeAll(store, connections, alarm, results).pipe(
      Layer.provideMerge(SyncSchedulerLive),
    );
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
        version: versionOf(attachment.value),
        send: (message: string) => socket.send(message),
      },
    ];
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    const revocation = DISPLAY_REVOCATION_PATH.exec(url.pathname);
    if (revocation) return this.#revokeDisplay(request, decodeURIComponent(revocation[1]!));

    const setup = ROOM_SETUP_PATH.exec(url.pathname);
    if (setup) return this.#setUpRoom(request, setup[1] as SetupAction);

    if (url.pathname === HOST_STEP_PATH) return this.#takeHostStep(request);

    if (url.pathname === ANNOUNCE_PATH) return this.#announceChange(request);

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
    const version = protocolVersionOf(url);
    attach(server, { _tag: "Player", userId: user.id, connectionId: crypto.randomUUID(), version });
    this.ctx.acceptWebSocket(server);

    const arrival = { playerId: user.id, name: user.name, ...admissionRequestFor(room) };
    const exit = await this.#runtime.runPromiseExit(connect(openingFor(room), arrival));
    if (Exit.isFailure(exit)) {
      server.close(1008, "Not admitted");
      return new Response(Cause.pretty(exit.cause), { status: 403 });
    }
    this.ctx.waitUntil(this.#recordArrival(room, user.id));
    await this.ctx.storage.put(ROOM_CODE_KEY, room.code);
    this.ctx.waitUntil(this.#syncStatus());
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
  // A paired TV names itself and its token; a screen opened with the room's code alone (the one
  // code a room has) is let in too: displays see only what the room's TV shows.
  async #acceptDisplay(url: URL, room: Room): Promise<Response> {
    const pairedId = url.searchParams.get("displayId");
    const displayId = pairedId ?? `${CODE_DISPLAY_PREFIX}${crypto.randomUUID()}`;
    if (pairedId !== null) {
      const token = url.searchParams.get("token") ?? "";
      const authorized = await this.#authorizeDisplay(room.code, pairedId, token);
      if (!authorized) return new Response("Display not paired to this room", { status: 403 });
    }

    const version = protocolVersionOf(url);
    const exit = await this.#runtime.runPromiseExit(connectDisplay(openingFor(room), version));
    if (Exit.isFailure(exit)) return new Response(Cause.pretty(exit.cause), { status: 500 });

    const [client, server] = Object.values(new WebSocketPair());
    attach(server, { _tag: "Display", displayId, connectionId: crypto.randomUUID(), version });
    this.ctx.acceptWebSocket(server);
    for (const message of exit.value) server.send(message);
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

  async #setUpRoom(request: Request, action: SetupAction): Promise<Response> {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const body = await request.json().catch(() => null);
    const run = setupOf(action, body);
    if (Exit.isFailure(run)) {
      return Response.json({ message: Cause.pretty(run.cause) }, { status: BAD_REQUEST });
    }
    const exit = await this.#runtime.runPromiseExit(run.value);
    if (Exit.isSuccess(exit)) {
      this.ctx.waitUntil(this.#syncStatus());
      return new Response(null, { status: NO_CONTENT });
    }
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
    this.ctx.waitUntil(this.#syncStatus());
    return Option.match(exit.value, {
      onNone: () => new Response(null, { status: NO_CONTENT }),
      onSome: ({ reason, message }) => Response.json({ reason, message }, { status: CONFLICT }),
    });
  }

  // The worker changed the room outside it (its queue); its clients of protocol 2 hear so.
  async #announceChange(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const exit = await this.#runtime.runPromiseExit(announceChange);
    if (Exit.isSuccess(exit)) return new Response(null, { status: NO_CONTENT });
    return Response.json({ message: Cause.pretty(exit.cause) }, { status: SERVER_ERROR });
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

  // A finished game's scores go to the room's current session in D1. A failure leaves the
  // room's own record of them, so it is reported and the game goes on.
  async #recordScores(scores: ReadonlyArray<FinalScore>): Promise<void> {
    const code = await this.ctx.storage.get<string>(ROOM_CODE_KEY);
    if (code === undefined) return;
    const record = Effect.gen(function* () {
      const room = yield* RoomService.use((rooms) => rooms.getByCode(code));
      yield* SessionService.use((sessions) => sessions.recordScores(room, scores));
    });
    const exit = await Effect.runPromiseExit(
      record.pipe(
        Effect.provide(buildWorkerLayer(this.#env)),
        Effect.provideService(Scheduler.Scheduler, syncScheduler),
      ),
    );
    if (Exit.isFailure(exit)) {
      console.error(`Keeping room ${code}'s scores failed:`, Cause.pretty(exit.cause));
    }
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

  // The host's saved rooms list reads each room's state from its row (room.status); the room
  // keeps that row in step with its phase. Only a change of phase reaches the database, and a
  // failure only leaves the list behind, so it is logged, never thrown at a player.
  async #syncStatus(): Promise<void> {
    const code = await this.ctx.storage.get<string>(ROOM_CODE_KEY);
    if (code === undefined) return;
    const phase = await this.#runtime.runPromiseExit(currentPhase());
    if (Exit.isFailure(phase) || Option.isNone(phase.value)) return;
    const now = phase.value.value;
    if (now === this.#syncedPhase) return;
    this.#syncedPhase = now;
    if (now !== "Lobby") await this.ctx.storage.put(PLAYED_KEY, true);
    await this.#saveStatus(code, (saved) => statusToSave(saved, now));
  }

  // Everyone has gone and the object forgets the room: a live row is closed, or it would say
  // "lobby" or "game on" for good.
  async #closeStatus(): Promise<void> {
    const code = await this.ctx.storage.get<string>(ROOM_CODE_KEY);
    if (code === undefined) return;
    const played = (await this.ctx.storage.get<boolean>(PLAYED_KEY)) === true;
    await this.#saveStatus(code, (saved) => statusWhenEmptied(saved, played));
  }

  async #saveStatus(
    code: string,
    decide: (saved: Room["status"]) => Room["status"] | undefined,
  ): Promise<void> {
    const save = Effect.gen(function* () {
      const rooms = yield* RoomService;
      const room = yield* rooms.getByCode(code);
      const next = decide(room.status);
      if (next !== undefined) yield* rooms.update(code, { status: next });
    });
    const exit = await Effect.runPromiseExit(
      save.pipe(
        Effect.provide(buildWorkerLayer(this.#env)),
        Effect.provideService(Scheduler.Scheduler, syncScheduler),
      ),
    );
    if (Exit.isFailure(exit)) {
      console.error(`Saving room ${code}'s status failed:`, Cause.pretty(exit.cause));
    }
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string") return;
    const attachment = attachmentOf(ws);
    if (Option.isNone(attachment) || attachment.value._tag !== "Player") return;

    const userId = attachment.value.userId;
    const roomAction = await this.#runtime.runPromiseExit(receiveRoomAction(userId, message));
    if (Exit.isSuccess(roomAction) && roomAction.value) return;

    const exit = await this.#runtime.runPromiseExit(receive(userId, message));
    if (Exit.isFailure(exit)) {
      console.error("Room message failed:", Cause.pretty(exit.cause));
      return;
    }
    this.ctx.waitUntil(this.#syncStatus());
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
    this.ctx.waitUntil(this.#syncStatus());
  }

  async webSocketError(_ws: WebSocket, error: unknown): Promise<void> {
    console.error("WebSocket error:", error);
  }

  async alarm(): Promise<void> {
    const exit = await this.#runtime.runPromiseExit(fireDueTimers());
    const fired = Exit.isSuccess(exit) ? exit.value : 0;
    if (fired > 0) {
      await this.#syncStatus();
      return;
    }
    if (this.#sockets().length === 0) {
      // The row is closed first: it reads the room's code from the storage the wipe clears.
      await this.#closeStatus();
      const wipe = Effect.promise(() => this.ctx.storage.deleteAll());
      const forgot = await this.#runtime.runPromiseExit(forgetGames(wipe));
      if (Exit.isFailure(forgot))
        console.error("Forgetting idle games failed:", Cause.pretty(forgot.cause));
      this.#syncedPhase = undefined;
      return;
    }
    this.ctx.storage.setAlarm(Date.now() + IDLE_TIMEOUT_MS);
  }
}
