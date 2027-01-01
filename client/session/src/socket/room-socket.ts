import { Context, Effect, Layer, PubSub, Ref, Schema, Stream } from "effect";
import { Socket } from "effect/socket";
import {
  RoomActionMessage,
  type AnyGameDefinition,
  type ClientMessage,
  type GameAction,
  type GameEvent,
  type GamePlayerView,
  type RoomAction,
  type ServerMessage,
} from "@partyround/game-sdk";
import type { RoomKey } from "../room/room-key";
import type { SessionInput } from "../room/room-session-state";
import { ActionRejected, ActionTimedOut, type ActionError } from "../room/session-errors";
import { runConnectionLoop } from "./connection-loop";
import { clientCodecsFor } from "./game-codecs";
import { roomSocketUrl, SessionConfig } from "./session-config";

const OPEN_TIMEOUT_MS = 10_000;
// The room answers every request that names itself with `Accepted` or `Rejected` carrying its
// id; past this the action is reported as lost rather than left spinning.
export const ACTION_REPLY_TIMEOUT_MS = 10_000;

export interface RoomLink<G extends AnyGameDefinition> {
  readonly inputs: Stream.Stream<SessionInput<GamePlayerView<G>, GameEvent<G>>>;
  readonly request: (message: ClientMessage<GameAction<G>>) => Effect.Effect<void, ActionError>;
  // An action on the room itself; the room answers with its next Room message, not a reply.
  readonly tell: (action: RoomAction) => Effect.Effect<void>;
}

const encodeRoomAction = Schema.encodeSync(Schema.fromJsonString(RoomActionMessage));

type Reply<View, Event> = Extract<ServerMessage<View, Event>, { _tag: "Accepted" | "Rejected" }>;

// Every player hears every snapshot, so a snapshot says nothing about whose move it was: only a
// reply with this request's id answers it. A refusal without an id answers too: the room could
// not read the message, so it could not read its id either.
const answers =
  (requestId: string) =>
  <View, Event>(message: ServerMessage<View, Event>): message is Reply<View, Event> =>
    (message._tag === "Accepted" && message.requestId === requestId) ||
    (message._tag === "Rejected" &&
      (message.requestId === requestId || message.requestId === undefined));

const settle = <View, Event>(reply: Reply<View, Event>): Effect.Effect<void, ActionRejected> =>
  reply._tag === "Rejected"
    ? Effect.fail(new ActionRejected({ reason: reply.reason, message: reply.message }))
    : Effect.void;

const timedOut = () =>
  Effect.fail(new ActionTimedOut({ message: "The room did not answer in time" }));

const awaitReply = <View, Event>(
  subscription: PubSub.Subscription<ServerMessage<View, Event>>,
  requestId: string,
): Effect.Effect<Reply<View, Event>> => {
  const isAnswer = answers(requestId);
  return PubSub.take(subscription).pipe(
    Effect.repeat({ until: isAnswer }),
    Effect.map((message) => message as Reply<View, Event>),
  );
};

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
      // Ids only need to differ within this link: the room echoes each to this socket alone.
      const requestCount = yield* Ref.make(0);

      const inputs = Stream.callback<SessionInput<View, Event>>((queue) =>
        runConnectionLoop({ socket, writer, decode: codecs.decode, inputs: queue, replies }),
      );

      const request = (message: ClientMessage<GameAction<G>>) =>
        Effect.gen(function* () {
          const requestId = String(yield* Ref.updateAndGet(requestCount, (count) => count + 1));
          const subscription = yield* PubSub.subscribe(replies);
          yield* writer.write(codecs.encode({ ...message, requestId })).pipe(Effect.orDie);
          return yield* awaitReply(subscription, requestId);
        }).pipe(
          Effect.scoped,
          Effect.timeoutOrElse({ duration: ACTION_REPLY_TIMEOUT_MS, orElse: timedOut }),
          Effect.flatMap(settle),
        );

      const tell = (action: RoomAction) =>
        writer.write(encodeRoomAction(RoomActionMessage.make({ action }))).pipe(Effect.orDie);

      return { inputs, request, tell } satisfies RoomLink<G>;
    });

    return { connect };
  }),
}) {
  static readonly layer = Layer.effect(RoomSocket, RoomSocket.make);
}
