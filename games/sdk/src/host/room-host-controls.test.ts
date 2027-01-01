import { describe, expect, it } from "vitest";
import type { RoomPlan } from "@partyround/schema";
import type { Seat } from "../seat";
import type { RoomState } from "../room/room-state";
import {
  firstFocusedControl,
  gridCellKey,
  type HostControls,
  hostGameStep,
  playPauseControl,
  primaryControl,
} from "./host-control";
import { roomHostControls } from "./room-host-controls";

type View = { readonly _tag: "Over" } | { readonly _tag: "Busy" };

const seat = (playerId: string, overrides: Partial<Seat> = {}): Seat => ({
  playerId,
  name: playerId,
  role: "guest",
  presence: "online",
  readiness: "ready",
  ...overrides,
});

const host = seat("ana", { role: "host" });
const seats = [host, seat("ben")];

const gameControls = (view: View): HostControls<unknown> =>
  view._tag === "Over"
    ? {
        actions: [primaryControl("next-round", { en: "Next", ru: "Дальше" }, hostGameStep("Next"))],
        picks: [],
        note: null,
      }
    : { actions: [], picks: [], note: { en: "Answering", ru: "Отвечают" } };

const night = (index: number): RoomPlan => ({
  _tag: "Playing",
  index,
  night: {
    gameNightId: "n1",
    title: "Friday",
    games: [
      { gameId: "quiz", packId: "p1", packTitle: "Films" },
      { gameId: "who-am-i", packId: "p2", packTitle: "Heroes" },
    ],
  },
});

const controlsOf = (room: RoomState<View>, plan?: RoomPlan, reviewCount = 0) =>
  roomHostControls({
    room,
    plan,
    lineup: { minPlayers: 2, host: "plays" },
    game: gameControls,
    gameTitle: (id) => ({ en: id, ru: id }),
    reviewCount: () => reviewCount,
  });

const ids = (controls: HostControls<unknown>) => controls.actions.map((control) => control.id);

describe("roomHostControls", () => {
  it("offers Start in the lobby, and Play/Pause presses it once everyone is ready", () => {
    const controls = controlsOf({ _tag: "Lobby", seats });
    expect(ids(controls)).toEqual(["start"]);
    expect(playPauseControl(controls)?.step).toEqual({ _tag: "Room", command: { _tag: "Start" } });
  });

  it("keeps Start on the bar, saying who it waits for, until players are ready", () => {
    const waiting = [host, seat("ben", { readiness: "waiting" })];
    const controls = controlsOf({ _tag: "Lobby", seats: waiting });
    expect(controls.actions[0]?.waiting?.en).toBe("Waiting for 1 player to get ready");
    expect(playPauseControl(controls)).toBeUndefined();
    const alone = controlsOf({ _tag: "Lobby", seats: [host] });
    expect(alone.actions[0]?.waiting?.ru).toBe("Нужно ещё игроков: 1");
  });

  it("asks the host to open the room on the phone when nobody holds the host's seat", () => {
    const controls = controlsOf({ _tag: "Lobby", seats: [seat("ben")] });
    expect(controls.actions).toEqual([]);
    expect(controls.note?.en).toContain("on your phone");
  });

  it("lets a night's lobby step back to the game set aside, or on to the next", () => {
    const controls = controlsOf({ _tag: "Lobby", seats }, night(1));
    expect(ids(controls)).toEqual(["start", "next-game", "previous-game"]);
    expect(playPauseControl(controls)?.id).toBe("start");
  });

  it("offers nothing during the countdown", () => {
    expect(controlsOf({ _tag: "Starting", seats, startsAt: 0 }).actions).toEqual([]);
  });

  it("adds End game, behind a confirmation, after the game's own controls", () => {
    const controls = controlsOf({ _tag: "Playing", seats, game: { _tag: "Over" } });
    expect(ids(controls)).toEqual(["next-round", "end-game"]);
    const end = controls.actions[1];
    expect(end?.confirm?.title.en).toBe("End this game?");
    expect(end?.emphasis).toBe("secondary");
    expect(firstFocusedControl(controls)?.id).toBe("next-round");
  });

  it("keeps the game's note while phones play, with End game still there", () => {
    const controls = controlsOf({ _tag: "Playing", seats, game: { _tag: "Busy" } });
    expect(controls.note?.en).toBe("Answering");
    expect(ids(controls)).toEqual(["end-game"]);
    expect(playPauseControl(controls)).toBeUndefined();
  });

  it("asks before leaving a running game for the next one of the night", () => {
    const controls = controlsOf({ _tag: "Playing", seats, game: { _tag: "Busy" } }, night(0));
    const next = controls.actions.find((control) => control.id === "next-game");
    expect(next?.label.en).toBe("Next: who-am-i");
    expect(next?.confirm).not.toBeNull();
    expect(next?.step).toEqual({ _tag: "Night", move: "Next" });
  });

  it("makes the next game primary once a game is finished, and finishing on the last", () => {
    const finished: RoomState<View> = { _tag: "Finished", seats, game: { _tag: "Over" } };
    const next = playPauseControl(controlsOf(finished, night(0)));
    expect(next?.label.en).toBe("Next: who-am-i");
    const last = playPauseControl(controlsOf(finished, night(1)));
    expect(last?.label.en).toBe("Finish the night");
    expect(ids(controlsOf(finished))).toEqual(["resume-game"]);
  });

  it("offers to resume an ended game, never as the Play/Pause step", () => {
    const finished: RoomState<View> = { _tag: "Finished", seats, game: { _tag: "Over" } };
    const controls = controlsOf(finished, night(0));
    expect(ids(controls)).toEqual(["next-game", "resume-game"]);
    const resume = controls.actions[1];
    expect(resume?.step).toEqual({ _tag: "Room", command: { _tag: "Resume" } });
    expect(resume?.emphasis).toBe("secondary");
    expect(playPauseControl(controls)?.id).toBe("next-game");
  });

  it("offers the review once a game with questions is over, primary with no next game", () => {
    const finished: RoomState<View> = { _tag: "Finished", seats, game: { _tag: "Over" } };
    const alone = controlsOf(finished, undefined, 3);
    expect(ids(alone)).toEqual(["review", "resume-game"]);
    expect(playPauseControl(alone)?.step).toEqual({
      _tag: "Room",
      command: { _tag: "Review", index: 0 },
    });
    const inNight = controlsOf(finished, night(0), 3);
    expect(ids(inNight)).toEqual(["next-game", "review", "resume-game"]);
    expect(playPauseControl(inNight)?.id).toBe("next-game");
  });

  it("steps through the review and leads back to the results from the last question", () => {
    const at = (review: number): RoomState<View> => ({
      _tag: "Finished",
      seats,
      game: { _tag: "Over" },
      review,
    });
    const first = controlsOf(at(0), night(0), 3);
    expect(ids(first)).toEqual(["review-next", "review-back"]);
    expect(first.actions[0]?.step).toEqual({
      _tag: "Room",
      command: { _tag: "Review", index: 1 },
    });
    const middle = controlsOf(at(1), undefined, 3);
    expect(ids(middle)).toEqual(["review-next", "review-previous", "review-back"]);
    const last = controlsOf(at(2), undefined, 3);
    expect(ids(last)).toEqual(["review-next", "review-previous"]);
    expect(last.actions[0]?.label.en).toBe("Back to the results");
    expect(last.actions[0]?.step).toEqual({
      _tag: "Room",
      command: { _tag: "Review", index: null },
    });
  });

  it("goes back to the night's previous game behind a confirmation, not from the first", () => {
    const playing: RoomState<View> = { _tag: "Playing", seats, game: { _tag: "Busy" } };
    expect(ids(controlsOf(playing, night(0)))).not.toContain("previous-game");
    const back = controlsOf(playing, night(1)).actions.find(
      (control) => control.id === "previous-game",
    );
    expect(back?.label.en).toBe("Back: quiz");
    expect(back?.step).toEqual({ _tag: "Night", move: "Previous" });
    expect(back?.confirm?.message.en).toContain("exactly where it stopped");
  });

  it("reopens a finished night on its last game", () => {
    const last = night(1);
    if (last._tag !== "Playing") throw new Error("expected a running night");
    const over: RoomPlan = { _tag: "Finished", night: last.night };
    const playing: RoomState<View> = { _tag: "Playing", seats, game: { _tag: "Busy" } };
    const back = controlsOf(playing, over).actions.find(
      (control) => control.id === "previous-game",
    );
    expect(back?.label.en).toBe("Back: who-am-i");
  });
});

describe("where focus starts", () => {
  const pick = { key: gridCellKey(0, 0), label: { en: "A", ru: "А" }, step: hostGameStep("A") };
  const end = primaryControl("end", { en: "End", ru: "Конец" }, hostGameStep("E"));
  const secondary = { ...end, emphasis: "secondary" as const };

  it("starts on the primary control, even with cells to pick", () => {
    expect(firstFocusedControl({ actions: [end], picks: [pick], note: null })?.id).toBe("end");
  });

  it("starts on the board when the bar has nothing primary", () => {
    const controls = { actions: [secondary], picks: [pick], note: null };
    expect(firstFocusedControl(controls)).toBeUndefined();
    expect(firstFocusedControl({ ...controls, picks: [] })?.id).toBe("end");
  });
});
