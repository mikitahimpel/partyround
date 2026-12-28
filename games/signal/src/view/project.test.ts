import { Schema } from "effect";
import { describe, expect, it } from "vitest";
import { Signal } from "../definition";
import {
  applyOk,
  guessersOf,
  PLAYERS,
  revealing,
  roundOver,
  sending,
} from "../fixtures.test-support";
import { SignalView } from "./view-schema";

const lockedOnce = () => {
  const state = revealing();
  const [guesser = ""] = guessersOf(state);
  return { state: applyOk(state, guesser, { _tag: "Lock", candidateIndex: 4 }), guesser };
};

describe("Signal projections", () => {
  it("shows the target only to the Sender", () => {
    const state = sending();
    for (const player of PLAYERS) {
      const { viewer } = projectSending(Signal.projectPlayer(state, player));
      const isSender = player === state.round.senderId;
      expect(viewer._tag).toBe(isSender ? "Sender" : "Guesser");
      expect("targetIndex" in viewer).toBe(isSender);
    }
    expect(projectSending(Signal.projectDisplay(state)).viewer).toEqual({ _tag: "Watcher" });
  });

  it("never sends the target index or unrevealed clues to guessers or the display", () => {
    const { state } = lockedOnce();
    const guesserView = Signal.projectPlayer(state, guessersOf(revealing())[1] ?? "");
    for (const view of [guesserView, Signal.projectDisplay(state)]) {
      const text = JSON.stringify(view);
      expect(text).not.toContain("targetIndex");
      expect(text).not.toContain("correct");
      if (view._tag !== "Revealing") throw new Error("expected Revealing");
      expect(view.clues).toHaveLength(1);
    }
  });

  it("gives the Sender every planned clue during the reveal", () => {
    const state = revealing();
    const view = Signal.projectPlayer(state, state.round.senderId);
    if (view._tag !== "Revealing") throw new Error("expected Revealing");
    expect(view.clues).toHaveLength(3);
  });

  it("shows a guesser their own lock but only who locked and when for others", () => {
    const { state, guesser } = lockedOnce();
    const own = Signal.projectPlayer(state, guesser);
    if (own._tag !== "Revealing" || own.viewer._tag !== "Guesser") throw new Error("bad view");
    expect(own.viewer.lock).toMatchObject({ playerId: guesser, candidateIndex: 4 });
    expect(own.locks).toEqual([{ playerId: guesser, afterClue: 1 }]);
  });

  it("reveals the target, every lock and the awards once the round is over", () => {
    const view = Signal.projectDisplay(roundOver());
    if (view._tag !== "RoundOver") throw new Error("expected RoundOver");
    expect(view.locks.every((lock) => "correct" in lock)).toBe(true);
    expect(view.awards).toHaveLength(PLAYERS.length);
  });

  it("produces views that encode with the view schema", () => {
    for (const state of [sending(), revealing(), roundOver()]) {
      const views = [Signal.projectDisplay(state), Signal.projectPlayer(state, PLAYERS[0])];
      for (const view of views) expect(() => Schema.encodeSync(SignalView)(view)).not.toThrow();
    }
  });
});

const projectSending = (view: SignalView) => {
  if (view._tag !== "Sending") throw new Error("expected Sending");
  return view;
};
