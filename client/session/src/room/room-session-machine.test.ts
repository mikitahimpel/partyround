import { Option } from "effect";
import { describe, expect, it } from "vitest";
import type { RoomState, Seat, ServerMessage } from "@partyround/game-sdk";
import type { WhoAmIEvent, WhoAmIView } from "@partyround/game-who-am-i";
import { CloseReason, ConnectionEvent, ConnectionState } from "../connection/connection-state";
import { initialSession, transitionSession } from "./room-session-machine";
import { RoomSessionState, SessionInput, type SessionState } from "./room-session-state";
import { ActionRejected } from "./session-errors";

type Message = ServerMessage<WhoAmIView, WhoAmIEvent>;
type Input = SessionInput<WhoAmIView, WhoAmIEvent>;
type State = SessionState<WhoAmIView, WhoAmIEvent>;

const ana: Seat = {
  playerId: "ana",
  name: "Ana",
  role: "host",
  presence: "online",
  readiness: "waiting",
};

const lobby: RoomState<WhoAmIView> = { _tag: "Lobby", seats: [ana] };
const playing: RoomState<WhoAmIView> = {
  _tag: "Playing",
  seats: [ana],
  game: { _tag: "Writing", round: 1, roles: [] },
};

const server = (message: Message): Input => SessionInput.Server({ message });
const connection = (event: ConnectionEvent): Input => SessionInput.Connection({ event });
const run = (inputs: ReadonlyArray<Input>, from: State = initialSession()) =>
  inputs.reduce<State>(transitionSession, from);

const snapshot = (room: RoomState<WhoAmIView>) => server({ _tag: "Snapshot", room });
const rejected = server({ _tag: "Rejected", reason: "NotHost", message: "Only the host" });
const joined = server({
  _tag: "Event",
  event: { _tag: "PlayerJoined", playerId: "ben", name: "Ben" },
});

const roomOf = (state: State) => (state.room._tag === "Live" ? state.room.room : undefined);

describe("room session machine", () => {
  it("joins with the first snapshot and follows later ones", () => {
    expect(run([]).room).toEqual(RoomSessionState.Joining());
    expect(roomOf(run([snapshot(lobby)]))).toEqual(lobby);
    expect(roomOf(run([snapshot(lobby), snapshot(playing)]))).toEqual(playing);
  });

  it("keeps the latest pack the room says was loaded, without touching the room", () => {
    const first = { packId: "p1", title: "Heroes", count: 12, unit: "roles" };
    const second = { packId: "p2", title: "Villains", count: 8, unit: "roles" };
    const state = run([
      snapshot(lobby),
      server({ _tag: "PackLoaded", pack: first }),
      server({ _tag: "PackLoaded", pack: second }),
    ]);
    expect(Option.getOrUndefined(state.loadedPack)).toEqual(second);
    expect(roomOf(state)).toEqual(lobby);
    expect(run([]).loadedPack).toEqual(Option.none());
  });

  it("ignores events and rejections before the first snapshot", () => {
    expect(run([joined, rejected]).room).toEqual(RoomSessionState.Joining());
  });

  it("keeps the latest event and rejection until the next snapshot", () => {
    const state = run([snapshot(lobby), joined, rejected]);
    expect(state.room._tag === "Live" && Option.isSome(state.room.lastEvent)).toBe(true);
    const rejection = state.room._tag === "Live" ? state.room.rejection : Option.none();
    expect(Option.getOrUndefined(rejection)).toEqual(
      new ActionRejected({ reason: "NotHost", message: "Only the host" }),
    );
    const next = run([snapshot(playing)], state);
    expect(next.room._tag === "Live" && Option.isNone(next.room.rejection)).toBe(true);
  });

  it("keeps the room while the connection reconnects", () => {
    const state = run([
      connection(ConnectionEvent.Dial()),
      connection(ConnectionEvent.Opened()),
      snapshot(playing),
      connection(ConnectionEvent.Dropped({ message: "1006" })),
    ]);
    expect(state.connection).toEqual(ConnectionState.Reconnecting({ attempt: 1 }));
    expect(roomOf(state)).toEqual(playing);
  });

  it("records why the session closed", () => {
    const closed = connection(
      ConnectionEvent.Close({ reason: CloseReason.GaveUp({ attempts: 8 }) }),
    );
    expect(run([closed]).connection).toEqual(
      ConnectionState.Closed({ reason: CloseReason.GaveUp({ attempts: 8 }) }),
    );
  });

  it("stops following the room once it switches game", () => {
    const switched = server({ _tag: "Switched", mode: "signal" });
    const state = run([snapshot(lobby), switched, snapshot(playing), joined]);
    expect(state.room).toEqual(RoomSessionState.Switched({ mode: "signal" }));
  });
});
