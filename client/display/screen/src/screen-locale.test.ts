import { describe, expect, it } from "@effect/vitest";
import { Board, boardBigScreen } from "@partyround/game-board";
import { quizBigScreen } from "@partyround/game-quiz";
import type { GameContext } from "@partyround/game-sdk";

import { screenLocaleOf } from "./games.ts";
import { gameStageOf, RoomStage } from "./tv-screen.ts";

const context: GameContext = { now: 0, seed: 1, players: ["host", "ann", "ben", "cara"] };

const boardIn = (locale: "en" | "ru") =>
  gameStageOf("board", boardBigScreen, Board.projectDisplay(Board.initial({ locale }, context)));

const quiz = gameStageOf("quiz", quizBigScreen, { _tag: "Planning", round: 1, teams: [] });

describe("screenLocaleOf", () => {
  it("speaks the language of the board's questions, whatever the device speaks", () => {
    const playing = RoomStage.Playing({ seats: [], game: boardIn("ru"), timerEndsAt: null });
    expect(screenLocaleOf(playing, "en")).toBe("ru");
    const finished = RoomStage.Finished({ seats: [], game: boardIn("en") });
    expect(screenLocaleOf(finished, "ru")).toBe("en");
  });

  it("keeps the device's language before a game is on screen", () => {
    expect(screenLocaleOf(RoomStage.Lobby({ seats: [] }), "ru")).toBe("ru");
    expect(screenLocaleOf(RoomStage.Waiting(), "en")).toBe("en");
  });

  it("keeps the device's language for a game that names none", () => {
    const playing = RoomStage.Playing({ seats: [], game: quiz, timerEndsAt: null });
    expect(screenLocaleOf(playing, "ru")).toBe("ru");
  });
});
