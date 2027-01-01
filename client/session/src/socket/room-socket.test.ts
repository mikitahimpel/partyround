import { describe, expect, it } from "@effect/vitest";
import { Effect, Exit, Fiber, Layer, Ref, Stream } from "effect";
import { TestClock } from "effect/testing";
import type { RoomState } from "@partyround/game-sdk";
import { WhoAmI, type WhoAmIView } from "@partyround/game-who-am-i";
import { CloseReason, ConnectionState } from "../connection/connection-state";
import { RoomKey } from "../room/room-key";
import { initialSession, transitionSession } from "../room/room-session-machine";
import type { SessionState } from "../room/room-session-state";
import { ActionRejected } from "../room/session-errors";
import { makeFakeSockets } from "./fake-websocket.test-support";
import { HEARTBEAT_INTERVAL_MS, HEARTBEAT_TIMEOUT_MS, PING, PONG } from "./heartbeat";
import { MAX_RECONNECT_ATTEMPTS, RECONNECT_BASE_MS, RECONNECT_MAX_DELAY_MS } from "./reconnect";
import { ACTION_REPLY_TIMEOUT_MS, RoomSocket } from "./room-socket";
import { SessionConfig } from "./session-config";

const key = new RoomKey({ roomCode: "ABC", mode: "who-am-i", playerId: "ana", token: "t0k" });
const lobby: RoomState<WhoAmIView> = { _tag: "Lobby", seats: [] };
const snapshot = JSON.stringify({ _tag: "Snapshot", room: lobby });
const rejectedFor = (requestId?: string) =>
  JSON.stringify({ _tag: "Rejected", reason: "NotHost", message: "Host only", requestId });
const acceptedFor = (requestId: string) => JSON.stringify({ _tag: "Accepted", requestId });
const ready = { _tag: "Room", command: { _tag: "Ready" } } as const;
const sentWith = (requestId: string) => JSON.stringify({ ...ready, requestId });
// Long enough for any jittered, capped backoff step to elapse.
const PAST_ANY_BACKOFF_MS = RECONNECT_MAX_DELAY_MS * 2;
// Past the jittered second backoff step, yet short of the open timeout of the next dial.
const PAST_SECOND_BACKOFF_MS = RECONNECT_BASE_MS * 4;

const settle = Effect.gen(function* () {
  for (let turn = 0; turn < 50; turn++) yield* Effect.yieldNow;
});

const setup = () => {
  const fakes = makeFakeSockets();
  const config = Layer.succeed(SessionConfig, { apiUrl: "https://party.test/api" });
  const layer = RoomSocket.layer.pipe(Layer.provide(Layer.merge(fakes.layer, config)));
  const session = Effect.gen(function* () {
    const link = yield* RoomSocket.use((socket) => socket.connect(WhoAmI, key));
    const state = yield* Ref.make(initialSession<WhoAmIView, unknown>());
    yield* link.inputs.pipe(
      Stream.scan(initialSession<WhoAmIView, unknown>, transitionSession),
      Stream.runForEach((next) => Ref.set(state, next)),
      Effect.forkScoped,
    );
    yield* settle;
    return { link, state };
  });
  return { fakes, layer, session };
};

const connectionOf = (state: Ref.Ref<SessionState<WhoAmIView, unknown>>) =>
  Ref.get(state).pipe(Effect.map((session) => session.connection));

describe("RoomSocket", () => {
  it.effect("dials the room URL and folds snapshots into the session", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { state } = yield* session;
      expect(fakes.latest().url).toBe(
        "wss://party.test/api/ws/room/ABC?userId=ana&mode=who-am-i&token=t0k&v=2",
      );
      expect(yield* connectionOf(state)).toEqual(ConnectionState.Connecting({ attempt: 0 }));
      fakes.latest().open();
      fakes.latest().receive(snapshot);
      yield* settle;
      const current = yield* Ref.get(state);
      expect(current.connection).toEqual(ConnectionState.Open());
      expect(current.room._tag === "Live" && current.room.room).toEqual(lobby);
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

  it.effect("reconnects with backoff after the link drops", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { state } = yield* session;
      fakes.latest().open();
      yield* settle;
      fakes.latest().drop();
      yield* settle;
      expect(fakes.sockets).toHaveLength(2);
      expect(yield* connectionOf(state)).toEqual(ConnectionState.Connecting({ attempt: 1 }));
      fakes.latest().drop();
      yield* settle;
      expect(yield* connectionOf(state)).toEqual(ConnectionState.Reconnecting({ attempt: 2 }));
      expect(fakes.sockets).toHaveLength(2);
      yield* TestClock.adjust(PAST_SECOND_BACKOFF_MS);
      yield* settle;
      expect(fakes.sockets).toHaveLength(3);
      fakes.latest().open();
      yield* settle;
      expect(yield* connectionOf(state)).toEqual(ConnectionState.Open());
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

  it.effect("pings while open and reconnects when the server goes quiet", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { state } = yield* session;
      const first = fakes.latest();
      first.open();
      yield* settle;
      yield* TestClock.adjust(HEARTBEAT_INTERVAL_MS);
      yield* settle;
      expect(first.sent).toEqual([PING]);
      first.receive(PONG);
      yield* TestClock.adjust(HEARTBEAT_TIMEOUT_MS + HEARTBEAT_INTERVAL_MS);
      yield* settle;
      expect(fakes.sockets).toHaveLength(2);
      expect(yield* connectionOf(state)).toEqual(ConnectionState.Connecting({ attempt: 1 }));
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

  it.effect("gives up after the last reconnect attempt", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { state } = yield* session;
      for (let attempt = 0; attempt <= MAX_RECONNECT_ATTEMPTS; attempt++) {
        fakes.latest().drop();
        yield* settle;
        yield* TestClock.adjust(PAST_ANY_BACKOFF_MS);
        yield* settle;
      }
      expect(yield* connectionOf(state)).toEqual(
        ConnectionState.Closed({
          reason: CloseReason.GaveUp({ attempts: MAX_RECONNECT_ATTEMPTS }),
        }),
      );
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

  it.effect("settles a request with the server's reply", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { link } = yield* session;
      fakes.latest().open();
      yield* settle;
      const accepted = yield* Effect.forkChild(link.request(ready));
      yield* settle;
      expect(fakes.latest().sent).toEqual([sentWith("1")]);
      fakes.latest().receive(snapshot);
      fakes.latest().receive(acceptedFor("1"));
      expect(yield* Fiber.join(accepted)).toBeUndefined();
      const refused = yield* Effect.forkChild(Effect.exit(link.request(ready)));
      yield* settle;
      expect(fakes.latest().sent).toEqual([sentWith("1"), sentWith("2")]);
      fakes.latest().receive(rejectedFor("2"));
      expect(yield* Fiber.join(refused)).toEqual(
        Exit.fail(new ActionRejected({ reason: "NotHost", message: "Host only" })),
      );
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

  // Another player's move reaches every phone as a snapshot, often before the room answers this
  // one; settling on it reported refused moves as taken.
  it.effect("waits for its own answer past other players' snapshots and replies", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { link } = yield* session;
      fakes.latest().open();
      yield* settle;
      const first = yield* Effect.forkChild(Effect.exit(link.request(ready)));
      yield* settle;
      const second = yield* Effect.forkChild(Effect.exit(link.request(ready)));
      yield* settle;
      fakes.latest().receive(snapshot);
      fakes.latest().receive(acceptedFor("2"));
      yield* settle;
      expect(first.pollUnsafe()).toBeUndefined();
      fakes.latest().receive(rejectedFor("1"));
      expect(yield* Fiber.join(first)).toEqual(
        Exit.fail(new ActionRejected({ reason: "NotHost", message: "Host only" })),
      );
      expect(yield* Fiber.join(second)).toEqual(Exit.void);
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

  it.effect("takes a refusal without an id as the answer: the room could not read it", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { link } = yield* session;
      fakes.latest().open();
      yield* settle;
      const unread = yield* Effect.forkChild(Effect.exit(link.request(ready)));
      yield* settle;
      fakes.latest().receive(rejectedFor());
      expect(Exit.isFailure(yield* Fiber.join(unread))).toBe(true);
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

  it.effect("reports a request the room never answers", () => {
    const { fakes, layer, session } = setup();
    return Effect.gen(function* () {
      const { link } = yield* session;
      fakes.latest().open();
      yield* settle;
      const lost = yield* Effect.forkChild(Effect.exit(link.request(ready)));
      yield* settle;
      yield* TestClock.adjust(ACTION_REPLY_TIMEOUT_MS);
      const exit = yield* Fiber.join(lost);
      expect(Exit.isFailure(exit) && JSON.stringify(exit.cause)).toContain("ActionTimedOut");
    }).pipe(Effect.scoped, Effect.provide(layer));
  });
});
