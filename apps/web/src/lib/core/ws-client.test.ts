import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { createWsClient } from "./ws-client";

type WsEventHandler = (event: any) => void;

class MockWebSocket {
  static OPEN = 1;
  static CLOSED = 3;

  readyState = MockWebSocket.OPEN;
  url: string;
  private handlers = new Map<string, WsEventHandler[]>();
  sent: string[] = [];

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
    // Auto-fire open on next tick
    queueMicrotask(() => this.emit("open", {}));
  }

  addEventListener(type: string, handler: WsEventHandler) {
    if (!this.handlers.has(type)) this.handlers.set(type, []);
    this.handlers.get(type)!.push(handler);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = MockWebSocket.CLOSED;
  }

  emit(type: string, event: any) {
    for (const h of this.handlers.get(type) ?? []) h(event);
  }

  static instances: MockWebSocket[] = [];
  static reset() {
    MockWebSocket.instances = [];
  }
}

beforeEach(() => {
  MockWebSocket.reset();
  vi.stubGlobal("WebSocket", MockWebSocket);
  vi.stubGlobal("location", { protocol: "https:", host: "example.com" });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const lobby = { _tag: "Lobby", seats: [] };
const openSocket = async () => {
  await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
  const ws = MockWebSocket.instances[0];
  await vi.waitFor(() => expect(ws.readyState).toBe(MockWebSocket.OPEN));
  return ws;
};
const deliver = (ws: MockWebSocket, message: unknown) =>
  ws.emit("message", { data: JSON.stringify(message) });

describe("createWsClient", () => {
  test("constructs the room URL with mode and token", async () => {
    createWsClient("ROOM1", "user1", "quiz", "token-123");
    const ws = await openSocket();
    expect(ws.url).toBe(
      "wss://example.com/api/ws/room/ROOM1?userId=user1&mode=quiz&token=token-123",
    );
  });

  test("sends typed client messages as JSON", async () => {
    const client = createWsClient("R1", "u1", "who-am-i");
    const ws = await openSocket();
    await client.whenConnected();
    client.send({ _tag: "Game", action: { _tag: "WriteRole", name: "Ada" } });
    expect(JSON.parse(ws.sent[0])).toEqual({
      _tag: "Game",
      action: { _tag: "WriteRole", name: "Ada" },
    });
  });

  test("queues messages until the socket opens", async () => {
    const client = createWsClient("R1", "u1", "who-am-i");
    client.send({ _tag: "Room", command: { _tag: "Ready" } });
    const ws = await openSocket();
    await vi.waitFor(() => expect(ws.sent).toHaveLength(1));
    expect(JSON.parse(ws.sent[0])).toEqual({ _tag: "Room", command: { _tag: "Ready" } });
  });

  test("delivers decoded snapshots, events and rejections", async () => {
    const client = createWsClient("R1", "u1", "who-am-i");
    const snapshots = vi.fn();
    const events = vi.fn();
    const rejections = vi.fn();
    client.onSnapshot(snapshots);
    client.onEvent(events);
    client.onRejected(rejections);
    const ws = await openSocket();
    deliver(ws, { _tag: "Snapshot", room: lobby });
    deliver(ws, { _tag: "Event", event: { _tag: "PlayerReady", playerId: "u1" } });
    deliver(ws, { _tag: "Rejected", reason: "NotHost", message: "Only the host" });
    expect(snapshots).toHaveBeenCalledWith(lobby);
    expect(events).toHaveBeenCalledWith({ _tag: "PlayerReady", playerId: "u1" });
    expect(rejections).toHaveBeenCalledWith({ reason: "NotHost", message: "Only the host" });
  });

  test("drops malformed and unknown server messages", async () => {
    const client = createWsClient("R1", "u1", "who-am-i");
    const snapshots = vi.fn();
    client.onSnapshot(snapshots);
    const ws = await openSocket();
    ws.emit("message", { data: "{" });
    deliver(ws, { type: "sync", entity: "player", data: {} });
    deliver(ws, { _tag: "Snapshot", room: { _tag: "Lobby" } });
    expect(snapshots).not.toHaveBeenCalled();
  });

  test("unsubscribe removes a listener", async () => {
    const client = createWsClient("R1", "u1", "who-am-i");
    const snapshots = vi.fn();
    const unsubscribe = client.onSnapshot(snapshots);
    unsubscribe();
    deliver(await openSocket(), { _tag: "Snapshot", room: lobby });
    expect(snapshots).not.toHaveBeenCalled();
  });

  test("reports connection changes and reconnects with backoff", async () => {
    vi.useFakeTimers();
    const client = createWsClient("R1", "u1", "who-am-i");
    const changes = vi.fn();
    const reconnects = vi.fn();
    client.onConnectionChange(changes);
    client.onReconnect(reconnects);
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    await Promise.resolve();
    MockWebSocket.instances[0].emit("close", {});
    expect(changes).toHaveBeenLastCalledWith(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(MockWebSocket.instances).toHaveLength(2);
    await Promise.resolve();
    expect(reconnects).toHaveBeenCalledTimes(1);
    expect(changes).toHaveBeenLastCalledWith(true);
  });

  test("close stops reconnection", async () => {
    vi.useFakeTimers();
    const client = createWsClient("R1", "u1", "who-am-i");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    client.close();
    MockWebSocket.instances[0].emit("close", {});
    await vi.advanceTimersByTimeAsync(60_000);
    expect(MockWebSocket.instances).toHaveLength(1);
  });
});
