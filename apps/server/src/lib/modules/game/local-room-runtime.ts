import { Effect } from "effect";
import type { Context } from "hono";
import type { Game, Player } from "@party-games/schema";
import type { Env } from "../../../env";
import { requireAuth } from "../../core";
import { runWithLayer } from "../../run-effect";
import { RoomService } from "../room";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };
type RoomContext = Context<HonoEnv>;
type SyncAction = "insert" | "update" | "delete";

type LocalRoom = {
  readonly players: Map<string, Player>;
  readonly sockets: Map<WebSocket, string>;
  game: Game;
};

const rooms = new Map<string, LocalRoom>();

export const isLocalRoomRuntimeEnabled = () => {
  const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
    ?.NODE_ENV;
  return nodeEnv === "development";
};

const getLocalRoom = (roomCode: string): LocalRoom => {
  let room = rooms.get(roomCode);
  if (!room) {
    room = {
      players: new Map(),
      sockets: new Map(),
      game: { status: "waiting", activeRound: null, activeRolePosition: null },
    };
    rooms.set(roomCode, room);
  }
  return room;
};

const getRoomOwner = async (c: RoomContext, roomCode: string): Promise<string | Response> => {
  try {
    const room = await runWithLayer(
      Effect.flatMap(RoomService, (service) => service.getByCode(roomCode)),
      c.get("layer"),
    );
    return room.createdBy;
  } catch {
    return new Response("Room not found", { status: 404 });
  }
};

const getRoomCode = (c: RoomContext): string | Response => {
  const roomCode = c.req.param("roomCode");
  return roomCode ?? new Response("Not Found", { status: 404 });
};

const authenticate = async (c: RoomContext, url: URL): Promise<string | Response> => {
  const requestedUserId = url.searchParams.get("userId");
  const token = url.searchParams.get("token");
  const headers = new Headers(c.req.raw.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const user = await runWithLayer(requireAuth(headers), c.get("layer"));
    if (requestedUserId && requestedUserId !== user.id) {
      return new Response("Authenticated user mismatch", { status: 403 });
    }
    return user.id;
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
};

const ensurePlayer = (room: LocalRoom, userId: string, isAdmin: boolean): Player => {
  const existing = room.players.get(userId);
  if (existing) {
    const updated: Player = {
      ...existing,
      status: existing.status === "disconnected" ? "not-ready" : existing.status,
    };
    room.players.set(userId, updated);
    return updated;
  }

  const player: Player = { userId, isAdmin, status: "not-ready" };
  room.players.set(userId, player);
  return player;
};

const broadcast = <T>(
  room: LocalRoom,
  entity: string,
  action: SyncAction,
  data: T,
  except?: WebSocket,
) => {
  const message = JSON.stringify({ type: "sync", entity, action, data });
  for (const socket of room.sockets.keys()) {
    if (socket === except || socket.readyState !== WebSocket.OPEN) continue;
    socket.send(message);
  }
};

const getStateResponse = (room: LocalRoom) =>
  Response.json({
    game: room.game,
    players: [...room.players.values()],
    roles: [],
    questions: [],
    answers: [],
    teams: [],
  });

const handleAction = (
  room: LocalRoom,
  userId: string,
  ownerId: string,
  action: string,
):
  | { type: "sync"; entity: "player"; action: "update"; data: Player }
  | { type: "error"; code: string; message: string; action: string }
  | null => {
  const current = room.players.get(userId) ?? ensurePlayer(room, userId, userId === ownerId);

  if (action === "ready") {
    const updated: Player = { ...current, status: "ready" };
    room.players.set(userId, updated);
    broadcast(room, "player", "update", updated);
    return { type: "sync", entity: "player", action: "update", data: updated };
  }

  return null;
};

export const handleLocalRoomState = async (c: RoomContext): Promise<Response> => {
  const roomCode = getRoomCode(c);
  if (roomCode instanceof Response) return roomCode;
  const ownerId = await getRoomOwner(c, roomCode);
  if (ownerId instanceof Response) return ownerId;

  const url = new URL(c.req.raw.url);
  const userId = await authenticate(c, url);
  if (userId instanceof Response) return userId;

  const room = getLocalRoom(roomCode);
  ensurePlayer(room, userId, userId === ownerId);

  return getStateResponse(room);
};

export const handleLocalRoomAction = async (c: RoomContext): Promise<Response> => {
  const roomCode = getRoomCode(c);
  if (roomCode instanceof Response) return roomCode;
  const ownerId = await getRoomOwner(c, roomCode);
  if (ownerId instanceof Response) return ownerId;

  const url = new URL(c.req.raw.url);
  const userId = await authenticate(c, url);
  if (userId instanceof Response) return userId;

  const body = (await c.req.json()) as { action?: string };
  if (!body.action) {
    return Response.json(
      { type: "error", code: "BAD_ACTION", message: "Missing action" },
      { status: 400 },
    );
  }

  const room = getLocalRoom(roomCode);
  const result = handleAction(room, userId, ownerId, body.action);
  return Response.json(result ?? { type: "ack", action: body.action });
};

export const handleLocalRoomSocket = async (c: RoomContext): Promise<Response> => {
  const roomCode = getRoomCode(c);
  if (roomCode instanceof Response) return roomCode;
  const ownerId = await getRoomOwner(c, roomCode);
  if (ownerId instanceof Response) return ownerId;

  const url = new URL(c.req.raw.url);
  const userId = await authenticate(c, url);
  if (userId instanceof Response) return userId;

  const room = getLocalRoom(roomCode);
  const pair = new WebSocketPair();
  const [client, server] = Object.values(pair) as [WebSocket, WebSocket];

  server.accept();
  room.sockets.set(server, userId);

  const player = ensurePlayer(room, userId, userId === ownerId);
  broadcast(room, "player", "insert", player, server);

  server.addEventListener("message", (event) => {
    if (typeof event.data !== "string") return;

    try {
      const message = JSON.parse(event.data) as { type?: string; action?: string };
      if (message.type !== "action") return;

      handleAction(room, userId, ownerId, message.action ?? "");
    } catch {
      server.send(
        JSON.stringify({
          type: "error",
          code: "BAD_MESSAGE",
          message: "Could not parse room message",
        }),
      );
    }
  });

  server.addEventListener("close", () => {
    room.sockets.delete(server);
    const current = room.players.get(userId);
    if (!current) return;
    const updated: Player = { ...current, status: "disconnected" };
    room.players.set(userId, updated);
    broadcast(room, "player", "update", updated);
  });

  return new Response(null, { status: 101, webSocket: client });
};
