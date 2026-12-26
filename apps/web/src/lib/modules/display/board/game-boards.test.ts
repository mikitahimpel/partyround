import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-core";
import type { QuizView } from "@partyround/game-quiz";
import type { SignalView } from "@partyround/game-signal";
import type { WhoAmIView } from "@partyround/game-who-am-i";
import { formatClock, secondsLeft } from "./countdown";
import { quizBoard, signalBoard, whoAmIBoard } from "./game-boards";

const seat = (playerId: string, name: string): Seat => ({
  playerId,
  name,
  role: "guest",
  presence: "online",
  readiness: "ready",
});
const seats = [seat("ana", "Ana"), seat("ben", "Ben"), seat("cat", "Cat")];

const role = (createdBy: string, createdTo: string, position: number, isGuessed = false) => ({
  createdBy,
  createdTo,
  position,
  round: 1,
  name: isGuessed ? "Frida" : null,
  isGuessed,
});

describe("whoAmIBoard", () => {
  it("marks whose turn it is and who already guessed", () => {
    const view: WhoAmIView = {
      _tag: "Guessing",
      round: 1,
      turn: 1,
      roles: [role("ben", "ana", 0, true), role("cat", "ben", 1), role("ana", "cat", 2)],
    };
    expect(whoAmIBoard(view, seats)).toEqual({
      kind: "guesses",
      entries: [
        { id: "ana", name: "Ana", score: null, mark: "guessed" },
        { id: "ben", name: "Ben", score: null, mark: "turn" },
        { id: "cat", name: "Cat", score: null, mark: "none" },
      ],
    });
  });
});

describe("whoAmIBoard while writing", () => {
  it("stays empty until someone can guess", () => {
    const roles = [{ ...role("ben", "ana", 0), written: false }];
    const view: WhoAmIView = { _tag: "Writing", round: 1, roles };
    expect(whoAmIBoard(view, seats).entries).toEqual([]);
  });
});

describe("quizBoard", () => {
  const question = {
    id: "q1",
    question: "Capital of France?",
    controlType: "single-select" as const,
    options: [{ id: "a", label: "Paris" }],
    difficulty: "easy" as const,
  };

  it("ranks players by points and marks who answered the open question", () => {
    const view: QuizView = {
      _tag: "Answering",
      round: 1,
      index: 0,
      teams: [],
      questions: [question],
      answers: [{ questionId: "q1", userId: "ben", answeredAt: 1 }],
    };
    const board = quizBoard(view, seats);
    expect(board.entries.map((entry) => [entry.name, entry.mark])).toEqual([
      ["Ana", "none"],
      ["Ben", "guessed"],
      ["Cat", "none"],
    ]);
  });

  it("shows team totals once the round is scored", () => {
    const view: QuizView = {
      _tag: "RoundOver",
      round: 1,
      teams: [
        { id: "red", name: "Red", playerIds: ["ana"] },
        { id: "blue", name: "Blue", playerIds: ["ben", "cat"] },
      ],
      questions: [question],
      answers: [
        { questionId: "q1", userId: "ana", answeredAt: 1, isCorrect: true, points: 10 },
        { questionId: "q1", userId: "ben", answeredAt: 2, isCorrect: true, points: 10 },
        { questionId: "q1", userId: "cat", answeredAt: 3, isCorrect: true, points: 10 },
      ],
    };
    expect(quizBoard(view, seats).entries.map((entry) => [entry.name, entry.score])).toEqual([
      ["Blue", 20],
      ["Red", 10],
    ]);
  });
});

describe("signalBoard", () => {
  it("ranks scores and marks the sender", () => {
    const view: SignalView = {
      _tag: "Sending",
      round: { number: 1, totalRounds: 3, senderId: "cat", candidates: [], grid: [] },
      scores: [
        { playerId: "ana", points: 2 },
        { playerId: "cat", points: 5 },
      ],
      deadline: 1_000,
      viewer: { _tag: "Watcher" },
    };
    expect(signalBoard(view, seats).entries).toEqual([
      { id: "cat", name: "Cat", score: 5, mark: "turn" },
      { id: "ana", name: "Ana", score: 2, mark: "none" },
    ]);
  });
});

describe("countdown", () => {
  it("rounds up to whole seconds and never goes below zero", () => {
    expect(secondsLeft(10_500, 10_000)).toBe(1);
    expect(secondsLeft(9_000, 10_000)).toBe(0);
    expect(formatClock(75)).toBe("1:15");
  });
});
