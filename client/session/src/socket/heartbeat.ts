import { Clock, Effect, Ref, Schema } from "effect";
import type { Socket } from "effect/socket";

// The room Durable Object answers this frame itself (`setWebSocketAutoResponse`), so a ping
// costs no wake-up and any frame from the server counts as proof that the link is alive.
export const PING = "ping";
export const PONG = "pong";

export const HEARTBEAT_INTERVAL_MS = 15_000;
// Two missed pings: one can be lost to a slow frame without dropping a healthy link.
export const HEARTBEAT_TIMEOUT_MS = HEARTBEAT_INTERVAL_MS * 2;

export class HeartbeatMissed extends Schema.TaggedError<HeartbeatMissed>()("HeartbeatMissed", {
  message: Schema.String,
}) {}

export type LastSeen = Ref.Ref<number>;

export const markSeen = (lastSeen: LastSeen) =>
  Clock.currentTimeMillis.pipe(Effect.flatMap((now) => Ref.set(lastSeen, now)));

const checkAlive = Effect.fnUntraced(function* (lastSeen: LastSeen) {
  const now = yield* Clock.currentTimeMillis;
  const seen = yield* Ref.get(lastSeen);
  if (now - seen <= HEARTBEAT_TIMEOUT_MS) return;
  return yield* new HeartbeatMissed({ message: `No frame for ${now - seen}ms` });
});

export const heartbeat = (writer: Socket.Writer, lastSeen: LastSeen) =>
  Effect.gen(function* () {
    yield* Effect.sleep(HEARTBEAT_INTERVAL_MS);
    yield* checkAlive(lastSeen);
    yield* writer.write(PING);
  }).pipe(Effect.forever);
