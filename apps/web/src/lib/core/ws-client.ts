export type SyncAction = "insert" | "update" | "delete";

export interface SyncEvent<T = unknown> {
  readonly action: SyncAction;
  readonly data: T;
}

export interface WsClient {
  readonly sendAction: (action: string, payload: unknown) => void;
  readonly onEntity: <T>(entity: string, callback: (event: SyncEvent<T>) => void) => () => void;
  readonly close: () => void;
}

export function createWsClient(roomCode: string, userId: string, mode?: string): WsClient {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const modeParam = mode ? `&mode=${mode}` : "";
  const url = `${protocol}//${location.host}/api/ws/room/${roomCode}?userId=${userId}${modeParam}`;
  const ws = new WebSocket(url);

  const listeners = new Map<string, Set<(event: SyncEvent) => void>>();

  ws.addEventListener("message", (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type !== "sync") return;
      const entityListeners = listeners.get(msg.entity);
      if (!entityListeners) return;
      const syncEvent: SyncEvent = { action: msg.action, data: msg.data };
      for (const cb of entityListeners) {
        cb(syncEvent);
      }
    } catch {
      // ignore malformed messages
    }
  });

  return {
    sendAction: (action, payload) => {
      ws.send(JSON.stringify({ type: "action", action, payload }));
    },

    onEntity: <T>(entity: string, callback: (event: SyncEvent<T>) => void) => {
      if (!listeners.has(entity)) {
        listeners.set(entity, new Set());
      }
      const set = listeners.get(entity)!;
      set.add(callback as (event: SyncEvent) => void);
      return () => set.delete(callback as (event: SyncEvent) => void);
    },

    close: () => ws.close(),
  };
}
