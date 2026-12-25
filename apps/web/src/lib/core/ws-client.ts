import { Result } from "effect";
import {
  decodeMessageResult,
  encodeMessage,
  makeClientMessageSchema,
  makeServerMessageSchema,
  type ClientMessage,
  type RoomEvent,
  type RoomState,
  type ServerMessage,
  type ServerRejectionReason,
} from "@partyround/game-core";
import { gameFor } from "@partyround/games";
import type { GameModeId } from "@partyround/schema";
import { createListeners } from "./listeners";

export type RoomSnapshot = RoomState<unknown>;

export type WsRejection = {
  readonly reason: ServerRejectionReason;
  readonly message: string;
};

export type WsClient = {
  readonly send: (message: ClientMessage<unknown>) => void;
  readonly onSnapshot: (callback: (room: RoomSnapshot) => void) => () => void;
  readonly onEvent: (callback: (event: RoomEvent<unknown>) => void) => () => void;
  readonly onRejected: (callback: (rejection: WsRejection) => void) => () => void;
  readonly onConnectionChange: (callback: (connected: boolean) => void) => () => void;
  readonly whenConnected: () => Promise<void>;
  readonly onReconnect: (callback: () => void) => () => void;
  readonly close: () => void;
};

const INITIAL_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 30000;
const BACKOFF_JITTER = 0.5;

const roomUrl = (roomCode: string, userId: string, mode: GameModeId, token?: string | null) => {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const params = new URLSearchParams({ userId, mode });
  if (token) params.set("token", token);
  return `${protocol}//${location.host}/api/ws/room/${roomCode}?${params.toString()}`;
};

const codecsFor = (mode: GameModeId) => {
  const { schemas } = gameFor(mode);
  const serverMessage = makeServerMessageSchema({
    view: schemas.playerView,
    event: schemas.event,
  });
  return {
    decode: decodeMessageResult<ServerMessage<unknown, unknown>>(serverMessage),
    encode: encodeMessage<ClientMessage<unknown>>(makeClientMessageSchema(schemas.action)),
  };
};

export function createWsClient(
  roomCode: string,
  userId: string,
  mode: GameModeId,
  token?: string | null,
): WsClient {
  const url = roomUrl(roomCode, userId, mode, token);
  const codecs = codecsFor(mode);
  const snapshots = createListeners<RoomSnapshot>();
  const events = createListeners<RoomEvent<unknown>>();
  const rejections = createListeners<WsRejection>();
  const connections = createListeners<boolean>();
  const reconnects = createListeners<void>();
  const connectionWaiters = new Set<() => void>();
  const outbox: string[] = [];

  let ws: WebSocket | null = null;
  let connected = false;
  let backoff = INITIAL_BACKOFF_MS;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  function resolveConnectionWaiters() {
    const waiters = [...connectionWaiters];
    connectionWaiters.clear();
    for (const resolve of waiters) resolve();
  }

  function dispatch(message: ServerMessage<unknown, unknown>) {
    if (message._tag === "Snapshot") snapshots.emit(message.room);
    if (message._tag === "Event") events.emit(message.event);
    if (message._tag === "Rejected") {
      rejections.emit({ reason: message.reason, message: message.message });
    }
  }

  function handleRaw(raw: unknown) {
    if (typeof raw !== "string") return;
    const decoded = codecs.decode(raw);
    if (Result.isSuccess(decoded)) dispatch(decoded.success);
  }

  function flushOutbox() {
    while (outbox.length > 0 && ws?.readyState === WebSocket.OPEN) {
      ws.send(outbox.shift()!);
    }
  }

  function handleOpen(isReconnect: boolean) {
    backoff = INITIAL_BACKOFF_MS;
    connected = true;
    resolveConnectionWaiters();
    connections.emit(true);
    flushOutbox();
    if (isReconnect) reconnects.emit();
  }

  function handleClose() {
    connected = false;
    if (closed) return;
    connections.emit(false);
    scheduleReconnect();
  }

  function connect(isReconnect: boolean) {
    if (closed) return;
    ws = new WebSocket(url);
    ws.addEventListener("open", () => handleOpen(isReconnect));
    ws.addEventListener("message", (event) => handleRaw(event.data));
    ws.addEventListener("close", handleClose);
  }

  function scheduleReconnect() {
    if (closed || reconnectTimer !== null) return;
    const jitter = Math.random() * backoff * BACKOFF_JITTER;
    const delay = Math.min(backoff + jitter, MAX_BACKOFF_MS);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
      connect(true);
    }, delay);
  }

  connect(false);

  return {
    send: (message) => {
      const encoded = codecs.encode(message);
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(encoded);
        return;
      }
      outbox.push(encoded);
    },
    onSnapshot: snapshots.add,
    onEvent: events.add,
    onRejected: rejections.add,
    onConnectionChange: connections.add,
    whenConnected: () => {
      if (connected) return Promise.resolve();
      return new Promise((resolve) => connectionWaiters.add(resolve));
    },
    onReconnect: (callback) => reconnects.add(() => callback()),
    close: () => {
      closed = true;
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      connectionWaiters.clear();
      ws?.close();
    },
  };
}
