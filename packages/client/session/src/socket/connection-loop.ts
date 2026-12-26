import { type Cause, Clock, Effect, PubSub, Queue, Ref, Result } from "effect";
import type { Socket } from "effect/socket";
import { CloseReason, ConnectionEvent } from "../connection/connection-state";
import { LinkInput } from "./link-input";
import { heartbeat, markSeen, PONG, type LastSeen } from "./heartbeat";
import { MAX_RECONNECT_ATTEMPTS, reconnectSchedule } from "./reconnect";

export interface ConnectionLoopOptions<Message> {
  readonly socket: Socket.Socket;
  readonly writer: Socket.Writer;
  readonly decode: (raw: string) => Result.Result<Message, unknown>;
  readonly inputs: Queue.Enqueue<LinkInput<Message>, Cause.Done>;
  // Only a link that sends requests waits for replies; a read-only display leaves this out.
  readonly replies?: PubSub.PubSub<Message>;
}

const textDecoder = new TextDecoder();

const frameText = (frame: string | Uint8Array) =>
  typeof frame === "string" ? frame : textDecoder.decode(frame);

const publishReply = <Message>(options: ConnectionLoopOptions<Message>, message: Message) =>
  options.replies ? PubSub.publish(options.replies, message) : Effect.succeed(false);

const makeEmitter = <Message>(options: ConnectionLoopOptions<Message>) => ({
  connection: (event: ConnectionEvent) =>
    Queue.offer(options.inputs, LinkInput.Connection({ event })),
  server: (message: Message) =>
    Queue.offer(options.inputs, LinkInput.Server({ message })).pipe(
      Effect.andThen(publishReply(options, message)),
    ),
});

const handleFrame = Effect.fnUntraced(function* <Message>(
  options: ConnectionLoopOptions<Message>,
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

const readFrames = <Message>(
  options: ConnectionLoopOptions<Message>,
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
const connectOnce = <Message>(options: ConnectionLoopOptions<Message>) => {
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

export const runConnectionLoop = <Message>(options: ConnectionLoopOptions<Message>) =>
  connectOnce(options).pipe(
    Effect.retry(reconnectSchedule),
    Effect.forever,
    Effect.catch(() =>
      makeEmitter(options).connection(
        ConnectionEvent.Close({ reason: CloseReason.GaveUp({ attempts: MAX_RECONNECT_ATTEMPTS }) }),
      ),
    ),
  );
