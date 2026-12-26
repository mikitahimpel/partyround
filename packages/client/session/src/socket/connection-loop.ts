import { type Cause, Clock, Effect, PubSub, Queue, Ref, Result } from "effect";
import type { Socket } from "effect/socket";
import type { ServerMessage } from "@partyround/game-core";
import { CloseReason, ConnectionEvent } from "../connection/connection-state";
import { SessionInput } from "../room/room-session-state";
import { heartbeat, markSeen, PONG, type LastSeen } from "./heartbeat";
import { MAX_RECONNECT_ATTEMPTS, reconnectSchedule } from "./reconnect";

export interface ConnectionLoopOptions<View, Event> {
  readonly socket: Socket.Socket;
  readonly writer: Socket.Writer;
  readonly decode: (raw: string) => Result.Result<ServerMessage<View, Event>, unknown>;
  readonly inputs: Queue.Enqueue<SessionInput<View, Event>, Cause.Done>;
  readonly replies: PubSub.PubSub<ServerMessage<View, Event>>;
}

const textDecoder = new TextDecoder();

const frameText = (frame: string | Uint8Array) =>
  typeof frame === "string" ? frame : textDecoder.decode(frame);

const makeEmitter = <View, Event>(options: ConnectionLoopOptions<View, Event>) => ({
  connection: (event: ConnectionEvent) =>
    Queue.offer(options.inputs, SessionInput.Connection({ event })),
  server: (message: ServerMessage<View, Event>) =>
    Queue.offer(options.inputs, SessionInput.Server({ message })).pipe(
      Effect.andThen(PubSub.publish(options.replies, message)),
    ),
});

const handleFrame = Effect.fnUntraced(function* <View, Event>(
  options: ConnectionLoopOptions<View, Event>,
  lastSeen: LastSeen,
  frame: string | Uint8Array,
) {
  yield* markSeen(lastSeen);
  const text = frameText(frame);
  if (text === PONG) return;
  const decoded = options.decode(text);
  if (Result.isFailure(decoded)) {
    yield* Effect.logWarning("Ignoring an undecodable room message", decoded.failure);
    return;
  }
  yield* makeEmitter(options).server(decoded.success);
});

const readFrames = <View, Event>(
  options: ConnectionLoopOptions<View, Event>,
  reader: Socket.Reader,
  lastSeen: LastSeen,
) =>
  reader.pull.pipe(
    Effect.flatMap((frames) =>
      Effect.forEach(frames, (frame) => handleFrame(options, lastSeen, frame), { discard: true }),
    ),
    Effect.forever,
  );

const describeDrop = (error: { readonly message: string }) => error.message;

// Losing an open link ends the attempt successfully, so the next drop starts a fresh backoff.
const connectOnce = <View, Event>(options: ConnectionLoopOptions<View, Event>) => {
  const emit = makeEmitter(options);
  const dropped = (error: { readonly message: string }) =>
    emit.connection(ConnectionEvent.Dropped({ message: describeDrop(error) }));
  return Effect.gen(function* () {
    yield* emit.connection(ConnectionEvent.Dial());
    const reader = yield* options.socket.reader.pipe(Effect.tapError(dropped));
    const lastSeen = yield* Ref.make(yield* Clock.currentTimeMillis);
    yield* emit.connection(ConnectionEvent.Opened());
    const lost = yield* Effect.flip(
      Effect.raceFirst(readFrames(options, reader, lastSeen), heartbeat(options.writer, lastSeen)),
    );
    yield* dropped(lost);
  }).pipe(Effect.scoped);
};

export const runConnectionLoop = <View, Event>(options: ConnectionLoopOptions<View, Event>) =>
  connectOnce(options).pipe(
    Effect.retry(reconnectSchedule),
    Effect.forever,
    Effect.catch(() =>
      makeEmitter(options).connection(
        ConnectionEvent.Close({ reason: CloseReason.GaveUp({ attempts: MAX_RECONNECT_ATTEMPTS }) }),
      ),
    ),
  );
