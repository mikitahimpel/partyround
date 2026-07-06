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

describe("createWsClient", () => {
  test("constructs correct WebSocket URL", async () => {
    createWsClient("ROOM1", "user1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    expect(MockWebSocket.instances[0].url).toBe("wss://example.com/api/ws/room/ROOM1?userId=user1");
  });

  test("includes mode param when provided", async () => {
    createWsClient("ROOM1", "user1", "quiz");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    expect(MockWebSocket.instances[0].url).toContain("&mode=quiz");
  });

  test("includes token param when provided", async () => {
    createWsClient("ROOM1", "user1", "quiz", "token-123");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    expect(MockWebSocket.instances[0].url).toContain("token=token-123");
  });

  test("sendAction sends JSON message when connected", async () => {
    const client = createWsClient("R1", "u1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    const ws = MockWebSocket.instances[0];
    // Wait for open
    await vi.waitFor(() => expect(ws.sent.length).toBeGreaterThanOrEqual(0));

    client.sendAction("ready", { foo: 1 });
    expect(ws.sent).toHaveLength(1);
    expect(JSON.parse(ws.sent[0])).toEqual({
      type: "action",
      action: "ready",
      payload: { foo: 1 },
    });
  });

  test("queues messages when not connected", () => {
    // Prevent auto-open by overriding constructor
    const OrigMock = MockWebSocket;
    class NoAutoOpen extends OrigMock {
      constructor(url: string) {
        super(url);
        this.readyState = 0; // CONNECTING
      }
    }
    // Remove the auto-opened instance from the original constructor
    vi.stubGlobal("WebSocket", NoAutoOpen);

    const client = createWsClient("R1", "u1");
    client.sendAction("test", {});

    const ws = MockWebSocket.instances[MockWebSocket.instances.length - 1];
    // Message should not be sent since ws is not OPEN
    expect(ws.sent).toHaveLength(0);
  });

  test("queues messages on localhost while socket is not connected", () => {
    const OrigMock = MockWebSocket;
    class NoAutoOpen extends OrigMock {
      constructor(url: string) {
        super(url);
        this.readyState = 0; // CONNECTING
      }
    }
    vi.stubGlobal("WebSocket", NoAutoOpen);
    vi.stubGlobal("location", {
      protocol: "http:",
      host: "localhost:5173",
      hostname: "localhost",
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const client = createWsClient("R1", "u1", "who-am-i", "token-1");
    client.sendAction("ready", {});

    const ws = MockWebSocket.instances[MockWebSocket.instances.length - 1];
    expect(ws.url).toBe("ws://localhost:5173/api/ws/room/R1?userId=u1&token=token-1&mode=who-am-i");
    expect(ws.sent).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("onEntity receives sync messages for matching entity", async () => {
    const client = createWsClient("R1", "u1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    const ws = MockWebSocket.instances[0];

    const events: any[] = [];
    client.onEntity("player", (event) => events.push(event));

    ws.emit("message", {
      data: JSON.stringify({
        type: "sync",
        entity: "player",
        action: "insert",
        data: { userId: "u2" },
      }),
    });

    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({ action: "insert", data: { userId: "u2" } });
  });

  test("onEntity ignores messages for other entities", async () => {
    const client = createWsClient("R1", "u1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    const ws = MockWebSocket.instances[0];

    const events: any[] = [];
    client.onEntity("player", (event) => events.push(event));

    ws.emit("message", {
      data: JSON.stringify({ type: "sync", entity: "game", action: "update", data: {} }),
    });

    expect(events).toHaveLength(0);
  });

  test("onEntity unsubscribe removes listener", async () => {
    const client = createWsClient("R1", "u1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    const ws = MockWebSocket.instances[0];

    const events: any[] = [];
    const unsub = client.onEntity("player", (event) => events.push(event));
    unsub();

    ws.emit("message", {
      data: JSON.stringify({ type: "sync", entity: "player", action: "insert", data: {} }),
    });

    expect(events).toHaveLength(0);
  });

  test("onConnectionChange fires on open", async () => {
    const states: boolean[] = [];
    const client = createWsClient("R1", "u1");
    client.onConnectionChange((connected) => states.push(connected));

    await vi.waitFor(() => expect(states).toContain(true));
  });

  test("whenConnected resolves after the socket opens", async () => {
    const client = createWsClient("R1", "u1");
    let resolved = false;
    const promise = client.whenConnected().then(() => {
      resolved = true;
    });

    expect(resolved).toBe(false);

    await promise;
    expect(resolved).toBe(true);
  });

  test("whenConnected resolves immediately after the socket is already open", async () => {
    const client = createWsClient("R1", "u1");

    await client.whenConnected();
    const promise = client.whenConnected();

    await expect(promise).resolves.toBeUndefined();
  });

  test("onError fires for error messages", async () => {
    const client = createWsClient("R1", "u1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    const ws = MockWebSocket.instances[0];

    const errors: any[] = [];
    client.onError((err) => errors.push(err));

    ws.emit("message", {
      data: JSON.stringify({
        type: "error",
        code: "FORBIDDEN",
        message: "Not allowed",
        action: "join",
      }),
    });

    expect(errors).toHaveLength(1);
    expect(errors[0]).toEqual({ code: "FORBIDDEN", message: "Not allowed", action: "join" });
  });

  test("ignores malformed messages", async () => {
    const client = createWsClient("R1", "u1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    const ws = MockWebSocket.instances[0];

    const events: any[] = [];
    client.onEntity("player", (event) => events.push(event));

    // Should not throw
    ws.emit("message", { data: "not json" });
    expect(events).toHaveLength(0);
  });

  test("notifies reconnect listeners without emitting entity sentinel data", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);

    const client = createWsClient("R1", "u1");
    const entityEvents: any[] = [];
    const connectionStates: boolean[] = [];
    let reconnects = 0;

    client.onEntity("player", (event) => entityEvents.push(event));
    client.onConnectionChange((connected) => connectionStates.push(connected));
    client.onReconnect(() => (reconnects += 1));

    await Promise.resolve();
    expect(connectionStates).toEqual([true]);

    MockWebSocket.instances[0].emit("close", {});
    expect(connectionStates).toEqual([true, false]);

    await vi.advanceTimersByTimeAsync(1000);
    await Promise.resolve();

    expect(MockWebSocket.instances).toHaveLength(2);
    expect(connectionStates).toEqual([true, false, true]);
    expect(reconnects).toBe(1);
    expect(entityEvents).toEqual([]);

    client.close();
  });

  test("close stops reconnection and closes socket", async () => {
    const client = createWsClient("R1", "u1");
    await vi.waitFor(() => expect(MockWebSocket.instances).toHaveLength(1));
    const ws = MockWebSocket.instances[0];

    client.close();
    expect(ws.readyState).toBe(MockWebSocket.CLOSED);
  });
});
