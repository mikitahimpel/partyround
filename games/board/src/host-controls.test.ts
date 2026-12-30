import { describe, expect, it } from "vitest";
import { gridCellKey, playPauseControl } from "@partyround/game-sdk";
import {
  act,
  answering,
  applyOk,
  bidding,
  buzzing,
  finalAnswers,
  finalJudging,
  finalWagers,
  gameOver,
  gifting,
  HOST,
  PLAIN,
  picking,
  reading,
  revealed,
  setup,
  unanswered,
} from "./fixtures.test-support";
import { boardHostControls } from "./host-controls";
import { BoardAction } from "./schema/action";
import type { BoardState } from "./schema/state";
import { projectDisplay } from "./view/project";

const controlsOf = (state: BoardState) => boardHostControls(projectDisplay(state));
const actionIds = (state: BoardState) => controlsOf(state).actions.map((control) => control.id);

describe("Board host controls", () => {
  it("starts the game from setup", () => {
    const start = playPauseControl(controlsOf(setup()));
    expect(start?.step).toEqual({ _tag: "Game", action: BoardAction.cases.Begin.make({}) });
  });

  it("lets the host pick any open square on the board, and end the round after asking", () => {
    const controls = controlsOf(picking());
    expect(controls.picks).toHaveLength(25);
    const pick = controls.picks.find((candidate) => candidate.key === gridCellKey(1, 0));
    expect(pick?.step).toEqual({
      _tag: "Game",
      action: BoardAction.cases.PickCell.make(PLAIN),
    });
    const endRound = controls.actions.find((control) => control.id === "end-round");
    expect(endRound?.confirm?.message).toEqual({
      en: "25 questions left on the board will be skipped.",
      ru: "Несыгранные вопросы пропадут: 25.",
    });
    expect(playPauseControl(controls)).toBeUndefined();
  });

  it("continues after the answer, and drops the square just played", () => {
    expect(actionIds(revealed())).toEqual(["continue"]);
    const next = controlsOf(applyOk(revealed(), HOST, act.continue));
    expect(next.picks).toHaveLength(24);
    expect(next.picks.map((pick) => pick.key)).not.toContain(gridCellKey(PLAIN.theme, PLAIN.row));
  });

  it("judges each finalist, then offers another game", () => {
    expect(actionIds(finalJudging())).toEqual(["correct", "wrong"]);
    expect(playPauseControl(controlsOf(finalJudging()))?.step).toEqual({
      _tag: "Game",
      action: act.judgeFinal(true),
    });
    for (const state of [finalWagers(), finalAnswers()]) {
      expect(controlsOf(state).note).not.toBeNull();
    }
    expect(actionIds(gameOver())).toEqual(["play-again"]);
  });

  it("judges the player answering, right first", () => {
    const controls = controlsOf(answering());
    expect(controls.actions.map((control) => control.id)).toEqual(["correct", "wrong"]);
    expect(playPauseControl(controls)?.step).toEqual({
      _tag: "Game",
      action: BoardAction.cases.Judge.make({ correct: true }),
    });
  });

  it("can reveal a question nobody answers, and skip one being read", () => {
    expect(playPauseControl(controlsOf(unanswered()))?.id).toBe("reveal");
    expect(actionIds(reading())).toEqual(["reveal"]);
    expect(actionIds(buzzing())).toEqual(["reveal"]);
    expect(playPauseControl(controlsOf(buzzing()))).toBeUndefined();
  });

  it("waits while players give a question away or bid on their phones", () => {
    for (const state of [gifting(), bidding()]) {
      const controls = controlsOf(state);
      expect(controls.actions).toEqual([]);
      expect(controls.note).not.toBeNull();
    }
  });
});
