import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-sdk";
import type { PublicQuizQuestion } from "@partyround/schema";
import { projectQuizClient } from "./client";
import type { QuizView } from "./view";

const seat = (playerId: string): Seat => ({
  playerId,
  name: playerId.toUpperCase(),
  role: playerId === "ana" ? "host" : "guest",
  presence: "online",
  readiness: "ready",
});

const capital: PublicQuizQuestion = {
  id: "q1",
  question: "Capital of France?",
  controlType: "single-select",
  options: [
    { id: "a", label: "Paris" },
    { id: "b", label: "Lyon" },
  ],
  difficulty: "easy",
  position: 0,
};

const river: PublicQuizQuestion = {
  id: "q2",
  question: "River through Paris?",
  controlType: "text-input",
  options: [],
  difficulty: "easy",
  position: 1,
};

const teams = [
  { id: "owls", name: "Owls", playerIds: ["ana", "ben"] },
  { id: "foxes", name: "Foxes", playerIds: ["cleo"] },
];
const seats = ["ana", "ben", "cleo", "dan"].map(seat);

const revealedOn = (question: PublicQuizQuestion, accepted: ReadonlyArray<string>): QuizView => ({
  _tag: "Revealed",
  round: 1,
  teams,
  questions: [capital, river],
  index: question.id === "q1" ? 0 : 1,
  answers: [
    {
      questionId: question.id,
      userId: "ben",
      answeredAt: 1,
      selectedOptionIds: ["a"],
      textAnswer: "Seine",
      isCorrect: true,
      points: 10,
    },
    {
      questionId: question.id,
      userId: "cleo",
      answeredAt: 2,
      selectedOptionIds: ["b"],
      textAnswer: "Loire",
      isCorrect: false,
      points: 0,
    },
  ],
  reveal: { questionId: question.id, accepted, explanation: "Since 987." },
});

describe("revealed answer model", () => {
  it("marks the right options and reports each side, teams first by result", () => {
    const model = projectQuizClient(revealedOn(capital, ["a"]), { viewer: "ana", seats });
    expect(model.currentQuestion?.id).toBe("q1");
    expect(model.reveal).toMatchObject({
      correctOptionIds: ["a"],
      correctLabels: ["Paris"],
      explanation: "Since 987.",
    });
    expect(model.reveal?.outcomes).toEqual([
      {
        sideId: "owls",
        name: "Owls",
        isTeam: true,
        answered: true,
        isCorrect: true,
        points: 10,
        given: "Paris",
        isViewer: true,
      },
      {
        sideId: "foxes",
        name: "Foxes",
        isTeam: true,
        answered: true,
        isCorrect: false,
        points: 0,
        given: "Lyon",
        isViewer: false,
      },
      {
        sideId: "dan",
        name: "DAN",
        isTeam: false,
        answered: false,
        isCorrect: false,
        points: 0,
        given: undefined,
        isViewer: false,
      },
    ]);
    expect(model.reveal?.viewerOutcome).toMatchObject({ sideId: "owls", isCorrect: true });
  });

  it("lists the accepted spellings of a typed answer and what each side typed", () => {
    const model = projectQuizClient(revealedOn(river, ["Seine", "La Seine"]), {
      viewer: "cleo",
      seats,
    });
    expect(model.reveal?.correctOptionIds).toEqual([]);
    expect(model.reveal?.correctLabels).toEqual(["Seine", "La Seine"]);
    expect(model.reveal?.viewerOutcome).toMatchObject({ given: "Loire", isCorrect: false });
  });

  it("has no reveal while a question is open", () => {
    const open: QuizView = { ...revealedOn(capital, ["a"]), _tag: "Answering", answers: [] };
    const { reveal: _reveal, ...answering } = open as QuizView & { reveal?: unknown };
    expect(projectQuizClient(answering as QuizView, { viewer: "ana", seats }).reveal).toBe(
      undefined,
    );
  });
});
