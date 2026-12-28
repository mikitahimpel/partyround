import { Layer } from "effect";
import { Socket } from "effect/socket";

type Listener = (event: Socket.WebSocketEvent) => void;
type EventType = "open" | "message" | "error" | "close";

const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 3;
const ABNORMAL_CLOSURE = 1006;

export class FakeWebSocket implements Socket.WebSocketLike {
  readyState = CONNECTING;
  readonly sent: Array<string> = [];
  readonly #listeners = new Map<EventType, Set<Listener>>();

  constructor(readonly url: string) {}

  addEventListener(type: EventType, listener: Listener) {
    const listeners = this.#listeners.get(type) ?? new Set<Listener>();
    listeners.add(listener);
    this.#listeners.set(type, listeners);
  }

  removeEventListener(type: EventType, listener: Listener) {
    this.#listeners.get(type)?.delete(listener);
  }

  send(data: string | Uint8Array) {
    this.sent.push(typeof data === "string" ? data : new TextDecoder().decode(data));
  }

  close(code = 1000, reason?: string) {
    if (this.readyState === CLOSED) return;
    this.readyState = CLOSED;
    this.#emit("close", { code, reason });
  }

  open() {
    this.readyState = OPEN;
    this.#emit("open", {});
  }

  receive(data: string) {
    this.#emit("message", { data });
  }

  drop() {
    this.close(ABNORMAL_CLOSURE);
  }

  #emit(type: EventType, event: Socket.WebSocketEvent) {
    // A copy, because a listener may remove itself while the event is delivered.
    const listeners = Array.from(this.#listeners.get(type) ?? []);
    for (const listener of listeners) listener({ type, ...event });
  }
}

export const makeFakeSockets = () => {
  const sockets: Array<FakeWebSocket> = [];
  const layer = Layer.succeed(Socket.WebSocketConstructor, (url: string) => {
    const socket = new FakeWebSocket(url);
    sockets.push(socket);
    return socket;
  });
  const latest = () => {
    const socket = sockets.at(-1);
    if (!socket) throw new Error("No socket was dialled");
    return socket;
  };
  return { sockets, layer, latest };
};
