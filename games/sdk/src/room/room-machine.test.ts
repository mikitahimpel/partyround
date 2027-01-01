import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { Counter } from "../testing/counter-game";
import { playerInput, transitionRoom } from "./room-machine";
import type { RoomInput } from "./room-input";
import { emptyRoom, type RoomState } from "./room-state";
import { START_COUNTDOWN_MS } from "./start-transitions";

type CounterRoom = RoomState<{ readonly _tag: "Counting"; readonly count: number }>;
type CounterInput = RoomInput<{ readonly _tag: "Bump" } | { readonly _tag: "Fail" }>;

const NOW = 1_000;
const context = { now: NOW, seed: 7, config: {} };

const apply = (state: CounterRoom, input: CounterInput) =>
  transitionRoom(Counter, state, input, context);

const applyAll = (inputs: ReadonlyArray<CounterInput>) =>
  inputs.reduce<CounterRoom>(
    (state, input) => Result.getOrThrow(apply(state, input)).state,
    emptyRoom(),
  );

const hostAndGuest: ReadonlyArray<CounterInput> = [
  { _tag: "Join", playerId: "host", name: "Host", role: "host" },
  { _tag: "Join", playerId: "guest", name: "Guest", role: "guest" },
];

const readyLobby = [
  ...hostAndGuest,
  { _tag: "Ready", playerId: "host" },
  { _tag: "Ready", playerId: "guest" },
] satisfies ReadonlyArray<CounterInput>;

const startedRoom = [
  ...readyLobby,
  { _tag: "Start", playerId: "host" },
  { _tag: "Countdown" },
] satisfies ReadonlyArray<CounterInput>;

const rejection = (state: CounterRoom, input: CounterInput) => {
  const result = apply(state, input);
  return Result.isFailure(result) ? result.failure.reason : undefined;
};

describe("room machine", () => {
  it("seats players in the lobby", () => {
    const state = applyAll(hostAndGuest);
    expect(state._tag).toBe("Lobby");
    expect(state.seats.map((seat) => seat.playerId)).toEqual(["host", "guest"]);
  });

  it("starts a countdown and schedules it as data", () => {
    const step = Result.getOrThrow(
      apply(applyAll(readyLobby), { _tag: "Start", playerId: "host" }),
    );
    expect(step.state).toMatchObject({ _tag: "Starting", startsAt: NOW + START_COUNTDOWN_MS });
    expect(step.timers).toEqual([
      {
        _tag: "Schedule",
        id: "room:countdown",
        at: NOW + START_COUNTDOWN_MS,
        input: { _tag: "Countdown" },
      },
    ]);
  });

  it("refuses to start for a guest, too few players or players not ready", () => {
    expect(rejection(applyAll(readyLobby), { _tag: "Start", playerId: "guest" })).toBe("NotHost");
    expect(rejection(applyAll(hostAndGuest.slice(0, 1)), { _tag: "Start", playerId: "host" })).toBe(
      "NotEnoughPlayers",
    );
    expect(rejection(applyAll(hostAndGuest), { _tag: "Start", playerId: "host" })).toBe(
      "PlayersNotReady",
    );
  });

  it("lets a ready player step back to waiting, which blocks the start again", () => {
    const unready = applyAll([...readyLobby, { _tag: "Unready", playerId: "guest" }]);
    expect(unready.seats.find((seat) => seat.playerId === "guest")?.readiness).toBe("waiting");
    expect(rejection(unready, { _tag: "Start", playerId: "host" })).toBe("PlayersNotReady");
  });

  it("keeps a player ready when they reconnect, as a reload does", () => {
    const back = applyAll([
      ...readyLobby,
      { _tag: "Leave", playerId: "guest" },
      { _tag: "Join", playerId: "guest", name: "Guest", role: "guest" },
    ]);
    expect(back.seats.find((seat) => seat.playerId === "guest")).toMatchObject({
      presence: "online",
      readiness: "ready",
    });
    expect(Result.getOrThrow(apply(back, { _tag: "Start", playerId: "host" })).state._tag).toBe(
      "Starting",
    );
  });

  it("ignores a disconnected player's readiness when starting", () => {
    const withGhost = applyAll([
      ...hostAndGuest,
      { _tag: "Join", playerId: "ghost", name: "Ghost", role: "guest" },
      { _tag: "Leave", playerId: "ghost" },
      { _tag: "Ready", playerId: "host" },
      { _tag: "Ready", playerId: "guest" },
    ]);
    const step = Result.getOrThrow(apply(withGhost, { _tag: "Start", playerId: "host" }));
    expect(step.state._tag).toBe("Starting");
  });

  it("starts without a presenting host getting ready, counting only those who play", () => {
    const Presented = { ...Counter, host: "presents" as const };
    const applyTo = (state: CounterRoom, input: CounterInput) =>
      transitionRoom(Presented, state, input, context);
    const second: CounterInput = { _tag: "Join", playerId: "anya", name: "Anya", role: "guest" };
    const oneReady = applyAll([...hostAndGuest, { _tag: "Ready", playerId: "guest" }]);
    const tooFew = applyTo(oneReady, { _tag: "Start", playerId: "host" });
    expect(Result.isFailure(tooFew) && tooFew.failure.reason).toBe("NotEnoughPlayers");
    const twoJoined = Result.getOrThrow(applyTo(oneReady, second)).state;
    const twoReady = Result.getOrThrow(
      applyTo(twoJoined, { _tag: "Ready", playerId: "anya" }),
    ).state;
    const started = Result.getOrThrow(applyTo(twoReady, { _tag: "Start", playerId: "host" }));
    expect(started.state._tag).toBe("Starting");
  });

  it("refuses a stale start once the room left the lobby", () => {
    const starting = applyAll([...readyLobby, { _tag: "Start", playerId: "host" }]);
    expect(rejection(starting, { _tag: "Start", playerId: "host" })).toBe("WrongPhase");
    expect(rejection(applyAll(startedRoom), { _tag: "Start", playerId: "host" })).toBe(
      "WrongPhase",
    );
  });

  it("begins the game when the countdown fires", () => {
    const state = applyAll(startedRoom);
    expect(state).toMatchObject({ _tag: "Playing", game: { _tag: "Counting", count: 0 } });
  });

  it("cancels the countdown when a player leaves", () => {
    const starting = applyAll([...readyLobby, { _tag: "Start", playerId: "host" }]);
    const step = Result.getOrThrow(apply(starting, { _tag: "Leave", playerId: "guest" }));
    expect(step.state._tag).toBe("Lobby");
    expect(step.timers).toEqual([{ _tag: "Cancel", id: "room:countdown" }]);
  });

  it("routes game actions and wraps game timers", () => {
    const state = applyAll(startedRoom);
    const step = Result.getOrThrow(apply(state, playerInput(state, "guest", { _tag: "Bump" })));
    expect(step.events).toEqual([{ _tag: "Game", event: { _tag: "Bumped", count: 1 } }]);
    expect(step.timers[0]).toMatchObject({
      _tag: "Schedule",
      input: { _tag: "Play", actor: { _tag: "Timer" }, action: { _tag: "Bump" } },
    });
  });

  it("passes game rejections through and refuses offline players", () => {
    const state = applyAll(startedRoom);
    expect(rejection(state, playerInput(state, "guest", { _tag: "Fail" }))).toBe("Invalid");
    const offline = Result.getOrThrow(apply(state, { _tag: "Leave", playerId: "guest" })).state;
    expect(rejection(offline, playerInput(offline, "guest", { _tag: "Bump" }))).toBe("NotSeated");
  });

  it("keeps newcomers out once the game started but lets players return", () => {
    const state = applyAll(startedRoom);
    const newcomer: CounterInput = { _tag: "Join", playerId: "late", name: "Late", role: "guest" };
    expect(rejection(state, newcomer)).toBe("WrongPhase");
    const offline = Result.getOrThrow(apply(state, { _tag: "Leave", playerId: "guest" })).state;
    const back = Result.getOrThrow(apply(offline, hostAndGuest[1] as CounterInput)).state;
    expect(back.seats[1]?.presence).toBe("online");
  });

  it("lets only the host finish the game", () => {
    const state = applyAll(startedRoom);
    expect(rejection(state, { _tag: "End", playerId: "guest" })).toBe("NotHost");
    const finished = Result.getOrThrow(apply(state, { _tag: "End", playerId: "host" })).state;
    expect(finished._tag).toBe("Finished");
  });

  it("lets the host resume a finished game exactly where it ended", () => {
    const playing = applyAll(startedRoom);
    const bumped = Result.getOrThrow(
      apply(playing, playerInput(playing, "guest", { _tag: "Bump" })),
    ).state;
    const finished = Result.getOrThrow(apply(bumped, { _tag: "End", playerId: "host" })).state;
    expect(rejection(finished, { _tag: "Resume", playerId: "guest" })).toBe("NotHost");
    const resumed = Result.getOrThrow(apply(finished, { _tag: "Resume", playerId: "host" }));
    expect(resumed.state).toEqual({ ...bumped, _tag: "Playing" });
    expect(resumed.events).toEqual([{ _tag: "GameResumed" }]);
  });

  it("lets the host step the big screens through the review, and back to the results", () => {
    const finished = applyAll([...startedRoom, { _tag: "End", playerId: "host" }]);
    const review = (index: number | null, playerId = "host"): CounterInput => ({
      _tag: "Review",
      playerId,
      index,
    });
    expect(rejection(finished, review(0, "guest"))).toBe("NotHost");
    expect(rejection(applyAll(startedRoom), review(0))).toBe("WrongPhase");
    const shown = Result.getOrThrow(apply(finished, review(2)));
    expect(shown.state).toEqual({ ...finished, review: 2 });
    expect(shown.events).toEqual([]);
    const back = Result.getOrThrow(apply(shown.state, review(null))).state;
    expect(back).toEqual(finished);
    const resumed = Result.getOrThrow(apply(shown.state, { _tag: "Resume", playerId: "host" }));
    expect(resumed.state).not.toHaveProperty("review");
  });

  it("resumes only a finished game", () => {
    expect(rejection(applyAll(startedRoom), { _tag: "Resume", playerId: "host" })).toBe(
      "WrongPhase",
    );
    expect(rejection(applyAll(hostAndGuest), { _tag: "Resume", playerId: "host" })).toBe(
      "WrongPhase",
    );
  });

  it("derives the actor role from the seat, not from the client", () => {
    const state = applyAll(startedRoom);
    expect(playerInput(state, "guest", { _tag: "Bump" })).toMatchObject({
      actor: { _tag: "Player", role: "guest" },
    });
  });
});
