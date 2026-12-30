import { Duration, Effect, Exit, Scope, Stream, SubscriptionRef } from "effect";
import {
  initialSession,
  RoomSocket,
  transitionSession,
  type RoomKey,
  type SessionState,
} from "@partyround/client-session";
import type {
  AnyGameDefinition,
  ClientMessage,
  GameAction,
  GameEvent,
  GamePlayerView,
  RoomCommand,
  RoomState,
} from "@partyround/game-sdk";
import { during, failWith, PlaytestFailed } from "./playtest-failed";

// A move crosses the Durable Object and comes back as a snapshot well within this; the longest
// wait a playthrough has is a Board question's reading pause, at most eight seconds.
export const SETTLE_TIMEOUT = Duration.seconds(15);

/** One player's phone: the room as the server last sent it to them, and their moves. */
export interface Seat<G extends AnyGameDefinition> {
  readonly name: string;
  readonly key: RoomKey;
  /** The room as this player sees it now; fails before the first snapshot. */
  readonly room: Effect.Effect<RoomState<GamePlayerView<G>>, PlaytestFailed>;
  /** Waits until this player's room satisfies `holds`, then returns it. */
  readonly until: (
    what: string,
    holds: (room: RoomState<GamePlayerView<G>>) => boolean,
  ) => Effect.Effect<RoomState<GamePlayerView<G>>, PlaytestFailed>;
  /** Sends a game move; the server must accept it. */
  readonly play: (action: GameAction<G>) => Effect.Effect<void, PlaytestFailed>;
  /** Sends a game move the server must refuse, and returns its reason. */
  readonly playRefused: (action: GameAction<G>) => Effect.Effect<string, PlaytestFailed>;
  /** Sends a room command (Ready, Start, End); the server must accept it. */
  readonly command: (command: RoomCommand) => Effect.Effect<void, PlaytestFailed>;
  /** Closes the phone's socket, as a dropped connection or a closed tab does. */
  readonly drop: Effect.Effect<void>;
}

type Live<View> = Extract<SessionState<View, unknown>["room"], { _tag: "Live" }>;

const liveRoom = <View, Event>(state: SessionState<View, Event>): RoomState<View> | null =>
  state.room._tag === "Live" ? (state.room as Live<View>).room : null;

/** Opens a player's socket the way the room page does and follows their session. */
export const sit = Effect.fn("Playtest.sit")(function* <G extends AnyGameDefinition>(
  game: G,
  name: string,
  key: RoomKey,
) {
  type View = GamePlayerView<G>;
  type Event = GameEvent<G>;
  const scope = yield* Scope.fork(yield* Effect.scope);
  const sockets = yield* RoomSocket;
  const link = yield* sockets.connect(game, key).pipe(Scope.provide(scope));
  const state = yield* SubscriptionRef.make(initialSession<View, Event>());
  const rejections = yield* SubscriptionRef.make<ReadonlyArray<string>>([]);
  yield* link.inputs.pipe(
    Stream.tap((input) => {
      if (input._tag !== "Server") return Effect.void;
      const message = input.message;
      if (message._tag !== "Rejected") return Effect.void;
      return SubscriptionRef.update(rejections, (seen) => [...seen, message.reason]);
    }),
    Stream.scan(initialSession<View, Event>, transitionSession),
    Stream.runForEach((next) => SubscriptionRef.set(state, next)),
    Effect.forkIn(scope),
  );

  const until = (what: string, holds: (room: RoomState<View>) => boolean) =>
    SubscriptionRef.changes(state).pipe(
      Stream.map(liveRoom),
      Stream.filter((room): room is RoomState<View> => room !== null && holds(room)),
      Stream.runHead,
      Effect.flatMap(Effect.fromOption),
      Effect.timeoutOrElse({
        duration: SETTLE_TIMEOUT,
        orElse: () =>
          SubscriptionRef.get(state).pipe(
            Effect.flatMap((last) =>
              Effect.fail(
                new PlaytestFailed({
                  message: `${name} never saw ${what}; last saw ${describeSession(last)}`,
                }),
              ),
            ),
          ),
      }),
      during(`${name} waiting for ${what}`),
    );

  const room = SubscriptionRef.get(state).pipe(
    Effect.map(liveRoom),
    Effect.flatMap(Effect.fromNullishOr),
    during(`${name} has no room yet`),
  );

  const send = (message: ClientMessage<GameAction<G>>) => link.request(message);

  const play = (action: GameAction<G>) =>
    send({ _tag: "Game", action }).pipe(during(`${name} playing ${tagOf(action)}`));

  // The request's own outcome cannot be trusted here: it settles on the first snapshot after
  // sending, and another player's move can broadcast one before the room answers this one. The
  // rejection itself always reaches the sender, so the session's record of them is read instead.
  const playRefused = (action: GameAction<G>) =>
    Effect.gen(function* () {
      const before = (yield* SubscriptionRef.get(rejections)).length;
      yield* Effect.exit(send({ _tag: "Game", action }));
      const seen = yield* SubscriptionRef.changes(rejections).pipe(
        Stream.filter((all) => all.length > before),
        Stream.runHead,
        Effect.flatMap(Effect.fromOption),
        Effect.timeoutOrElse({
          duration: SETTLE_TIMEOUT,
          orElse: () => failWith(`${name}'s ${tagOf(action)} was accepted`),
        }),
      );
      return seen[before] ?? "";
    }).pipe(during(`${name} trying ${tagOf(action)}`));

  const command = (roomCommand: RoomCommand) =>
    send({ _tag: "Room", command: roomCommand }).pipe(
      during(`${name} sending ${roomCommand._tag}`),
    );

  const seat: Seat<G> = {
    name,
    key,
    room,
    until,
    play,
    playRefused,
    command,
    drop: Scope.close(scope, Exit.void),
  };
  yield* until("the room", () => true);
  return seat;
});

const tagOf = (action: unknown) =>
  typeof action === "object" && action !== null && "_tag" in action
    ? String(action._tag)
    : "a move";

const describeSession = <View, Event>(state: SessionState<View, Event>) => {
  const room = liveRoom(state);
  if (room === null) return `${state.room._tag} (${state.connection._tag})`;
  const current = room;
  const game =
    current._tag === "Playing" || current._tag === "Finished"
      ? JSON.stringify(current.game).slice(0, 400)
      : "";
  return `${current._tag} ${game}`;
};
