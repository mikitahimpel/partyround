import { Context, Effect, Layer, PubSub, Stream } from "effect";
import { Socket } from "effect/socket";
import type {
  AnyGameDefinition,
  ClientMessage,
  GameAction,
  GameEvent,
  GamePlayerView,
  ServerMessage,
} from "@partyround/game-core";
import type { RoomKey } from "../room/room-key";
import type { SessionInput } from "../room/room-session-state";
import { ActionRejected, ActionTimedOut, type ActionError } from "../room/session-errors";
import { runConnectionLoop } from "./connection-loop";
import { clientCodecsFor } from "./game-codecs";
import { roomSocketUrl, SessionConfig } from "./session-config";

const OPEN_TIMEOUT_MS = 10_000;
// The server answers every accepted action with a snapshot and every refused one with a
// rejection; past this the action is reported as lost rather than left spinning.
export const ACTION_REPLY_TIMEOUT_MS = 10_000;

export interface RoomLink<G extends AnyGameDefinition> {
  readonly inputs: Stream.Stream<SessionInput<GamePlayerView<G>, GameEvent<G>>>;
  readonly request: (message: ClientMessage<GameAction<G>>) => Effect.Effect<void, ActionError>;
}

type Reply<View, Event> = Extract<ServerMessage<View, Event>, { _tag: "Snapshot" | "Rejected" }>;

const isReply = <View, Event>(
  message: ServerMessage<View, Event>,
): message is Reply<View, Event> => message._tag === "Snapshot" || message._tag === "Rejected";

const settle = <View, Event>(reply: Reply<View, Event>): Effect.Effect<void, ActionRejected> =>
  reply._tag === "Rejected"
    ? Effect.fail(new ActionRejected({ reason: reply.reason, message: reply.message }))
    : Effect.void;

const timedOut = () =>
  Effect.fail(new ActionTimedOut({ message: "The room did not answer in time" }));

const awaitReply = <View, Event>(
  subscription: PubSub.Subscription<ServerMessage<View, Event>>,
): Effect.Effect<Reply<View, Event>> =>
  PubSub.take(subscription).pipe(
    Effect.repeat({ until: isReply }),
    Effect.map((message) => message as Reply<View, Event>),
  );

export class RoomSocket extends Context.Service<RoomSocket>()("RoomSocket", {
  make: Effect.gen(function* () {
    const makeWebSocket = yield* Socket.WebSocketConstructor;
    const config = yield* SessionConfig;

    const connect = Effect.fn("RoomSocket.connect")(function* <G extends AnyGameDefinition>(
      game: G,
      key: RoomKey,
    ) {
      type View = GamePlayerView<G>;
      type Event = GameEvent<G>;
      const codecs = clientCodecsFor(game);
      const socket = yield* Socket.makeWebSocket(roomSocketUrl(config, key), {
        openTimeout: OPEN_TIMEOUT_MS,
      }).pipe(Effect.provideService(Socket.WebSocketConstructor, makeWebSocket));
      const writer = yield* socket.writer;
      const replies = yield* PubSub.unbounded<ServerMessage<View, Event>>();

      const inputs = Stream.callback<SessionInput<View, Event>>((queue) =>
        runConnectionLoop({ socket, writer, decode: codecs.decode, inputs: queue, replies }),
      );

      const request = (message: ClientMessage<GameAction<G>>) =>
        Effect.gen(function* () {
          const subscription = yield* PubSub.subscribe(replies);
          yield* writer.write(codecs.encode(message)).pipe(Effect.orDie);
          return yield* awaitReply(subscription);
        }).pipe(
          Effect.scoped,
          Effect.timeoutOrElse({ duration: ACTION_REPLY_TIMEOUT_MS, orElse: timedOut }),
          Effect.flatMap(settle),
        );

      return { inputs, request } satisfies RoomLink<G>;
    });

    return { connect };
  }),
}) {
  static readonly layer = Layer.effect(RoomSocket, RoomSocket.make);
}
