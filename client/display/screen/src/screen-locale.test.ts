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
  it("speaks the language of the board's questions, whatever the room or device speaks", () => {
    const playing = RoomStage.Playing({ seats: [], game: boardIn("ru"), timerEndsAt: null });
    expect(screenLocaleOf(playing, "en", "en")).toBe("ru");
    const finished = RoomStage.Finished({ seats: [], game: boardIn("en") });
    expect(screenLocaleOf(finished, "ru", "ru")).toBe("en");
  });

  it("speaks the room's language before a game is on screen", () => {
    expect(screenLocaleOf(RoomStage.Lobby({ seats: [] }), "ru", "en")).toBe("ru");
    expect(screenLocaleOf(RoomStage.Waiting(), "en", "ru")).toBe("en");
  });

  it("falls back to the device for a room that names no language", () => {
    expect(screenLocaleOf(RoomStage.Lobby({ seats: [] }), undefined, "ru")).toBe("ru");
  });

  it("keeps the room's language for a game that names none", () => {
    const playing = RoomStage.Playing({ seats: [], game: quiz, timerEndsAt: null });
    expect(screenLocaleOf(playing, "ru", "en")).toBe("ru");
  });
});
