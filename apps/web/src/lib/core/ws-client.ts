export type SyncAction = "insert" | "update" | "delete";

export type SyncEvent<T = unknown> = {
  readonly action: SyncAction;
  readonly data: T;
};

export type WsError = {
  readonly code: string;
  readonly message: string;
  readonly action?: string;
};

export type WsClient = {
  readonly sendAction: (action: string, payload: unknown) => void;
  readonly onEntity: <T>(entity: string, callback: (event: SyncEvent<T>) => void) => () => void;
  readonly onConnectionChange: (callback: (connected: boolean) => void) => () => void;
  readonly onError: (callback: (error: WsError) => void) => () => void;
  readonly close: () => void;
};

const INITIAL_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 30000;

export function createWsClient(
  roomCode: string,
  userId: string,
  mode?: string,
  token?: string | null,
): WsClient {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const params = new URLSearchParams({ userId });
  if (token) params.set("token", token);
  if (mode) params.set("mode", mode);
  const url = `${protocol}//${location.host}/api/ws/room/${roomCode}?${params.toString()}`;
  const useHttpFallback =
    location.protocol === "http:" &&
    (location.hostname === "localhost" || location.hostname === "127.0.0.1");

  const listeners = new Map<string, Set<(event: SyncEvent) => void>>();
  const connectionListeners = new Set<(connected: boolean) => void>();
  const errorListeners = new Set<(error: WsError) => void>();
  const messageQueue: string[] = [];

  let ws: WebSocket | null = null;
  let backoff = INITIAL_BACKOFF_MS;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  function notifyConnection(connected: boolean) {
    for (const cb of connectionListeners) {
      cb(connected);
    }
  }

  function notifyError(error: WsError) {
    for (const cb of errorListeners) {
      cb(error);
    }
  }

  function handleServerMessage(msg: any) {
    if (msg.type === "error") {
      notifyError({
        code: msg.code,
        message: msg.message,
        action: msg.action,
      });
      return;
    }

    if (msg.type !== "sync") return;
    const entityListeners = listeners.get(msg.entity);
    if (!entityListeners) return;
    const syncEvent: SyncEvent = { action: msg.action, data: msg.data };
    for (const cb of entityListeners) {
      cb(syncEvent);
    }
  }

  function flushQueue() {
    while (messageQueue.length > 0 && ws?.readyState === WebSocket.OPEN) {
      ws.send(messageQueue.shift()!);
    }
  }

  function fireReconnectEvent() {
    for (const entityListeners of listeners.values()) {
      const syncEvent: SyncEvent = { action: "update", data: { __reconnect: true } };
      for (const cb of entityListeners) {
        cb(syncEvent);
      }
    }
  }

  function connect(isReconnect: boolean) {
    if (closed) return;

    ws = new WebSocket(url);

    ws.addEventListener("open", () => {
      backoff = INITIAL_BACKOFF_MS;
      notifyConnection(true);
      flushQueue();
      if (isReconnect) {
        fireReconnectEvent();
      }
    });

    ws.addEventListener("message", (event) => {
      try {
        handleServerMessage(JSON.parse(event.data));
      } catch {
        /* malformed message */
      }
    });

    ws.addEventListener("close", () => {
      if (closed) return;
      notifyConnection(false);
      scheduleReconnect();
    });

    ws.addEventListener("error", () => {
      /* error is always followed by close */
    });
  }

  function scheduleReconnect() {
    if (closed || reconnectTimer !== null) return;
    const jitter = Math.random() * backoff * 0.5;
    const delay = Math.min(backoff + jitter, MAX_BACKOFF_MS);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
      connect(true);
    }, delay);
  }

  async function sendHttpFallback(action: string, payload: unknown) {
    try {
      const response = await fetch(`/api/ws/room/${roomCode}/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action, payload }),
      });
      if (!response.ok) throw new Error(`HTTP fallback failed: ${response.status}`);
      handleServerMessage(await response.json());
      notifyConnection(true);
    } catch {
      notifyConnection(false);
    }
  }

  if (useHttpFallback) {
    queueMicrotask(() => notifyConnection(true));
  } else {
    connect(false);
  }

  return {
    sendAction: (action, payload) => {
      const message = JSON.stringify({ type: "action", action, payload });
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(message);
      } else if (useHttpFallback) {
        void sendHttpFallback(action, payload);
      } else {
        messageQueue.push(message);
      }
    },

    onEntity: <T>(entity: string, callback: (event: SyncEvent<T>) => void) => {
      if (!listeners.has(entity)) {
        listeners.set(entity, new Set());
      }
      const set = listeners.get(entity)!;
      set.add(callback as (event: SyncEvent) => void);
      return () => set.delete(callback as (event: SyncEvent) => void);
    },

    onConnectionChange: (callback: (connected: boolean) => void) => {
      connectionListeners.add(callback);
      return () => connectionListeners.delete(callback);
    },

    onError: (callback: (error: WsError) => void) => {
      errorListeners.add(callback);
      return () => errorListeners.delete(callback);
    },

    close: () => {
      closed = true;
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      ws?.close();
    },
  };
}
