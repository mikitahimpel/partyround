import { describe, expect, it } from "vitest";
import { demoPlayerIds, demoSeats, type StageScreen } from "@partyround/game-sdk/screen";
import type { PublicQuizQuestion } from "@partyround/schema";
import { projectQuizClient } from "../client";
import type { QuizView } from "../view";
import { quizEyebrow, quizScreen } from "./screen";

// The demo's first player is its host; the board's teams are the next two.
const [host, ana, ben] = demoPlayerIds;
const scene = { seats: demoSeats, timerEndsAt: null, locale: "en" } as const;

const question = (
  id: string,
  category: string | undefined,
  points: number,
): PublicQuizQuestion => ({
  id,
  question: `${category ?? "Misc"} for ${points}`,
  controlType: "text-input",
  options: [],
  difficulty: "easy",
  points,
  round: 1,
  ...(category === undefined ? {} : { category }),
});

const QUESTIONS = [
  question("film-200", "Film", 200),
  question("film-100", "Film", 100),
  question("misc-100", undefined, 100),
];

const teams = [
  { id: "owls", name: "Owls", playerIds: [ana!] },
  { id: "foxes", name: "Foxes", playerIds: [ben!] },
];

const choosing: QuizView = {
  _tag: "Choosing",
  round: 1,
  teams,
  questions: QUESTIONS,
  answers: [],
  board: { chooser: "foxes", played: ["film-100"] },
};

const answering: QuizView = {
  _tag: "Answering",
  round: 1,
  teams,
  questions: QUESTIONS,
  answers: [],
  index: 0,
  board: { chooser: "foxes", played: ["film-100", "film-200"] },
};

const playOf = (screen: StageScreen) => {
  if (screen._tag !== "Play") throw new Error(`expected Play, got ${screen._tag}`);
  return screen;
};

describe("quiz board on the big screen", () => {
  it("shows the board with whose pick it is", () => {
    const { heading, body } = playOf(quizScreen(choosing, scene));
    expect(heading.title).toBe("Foxes picks a question");
    expect(body).toEqual([
      expect.objectContaining({
        _tag: "Grid",
        columns: [
          {
            title: "Film",
            cells: [
              { label: "100", state: "played" },
              { label: "200", state: "open" },
            ],
          },
          { title: "Questions", cells: [{ label: "100", state: "open" }] },
        ],
      }),
    ]);
    expect(quizEyebrow(choosing, "ru")).toBe("Сетка тем · раунд 1");
  });

  it("reads a board question's theme and price above it", () => {
    const { heading } = playOf(quizScreen(answering, scene));
    expect(heading.title).toBe("Film for 200");
    expect(heading.detail).toBe("Film · 200");
    expect(heading.prop?.counter).toEqual({ current: 2, total: 3 });
    expect(quizEyebrow(answering, "en")).toBe("Round 1 topic grid");
  });
});

describe("quiz board results", () => {
  it("sums up the round's own squares in the order they were picked", () => {
    const final = { ...question("final", "Finale", 500), round: 2 };
    const over: QuizView = {
      _tag: "RoundOver",
      round: 2,
      teams,
      questions: [...QUESTIONS, final],
      answers: [],
      board: { chooser: "owls", played: ["film-100", "film-200", "misc-100", "final"] },
    };
    const screen = quizScreen(over, scene);
    if (screen._tag !== "Results") throw new Error("expected Results");
    expect(screen.rows.map((row) => row.text)).toEqual(["Finale for 500"]);
  });
});

describe("quiz board on a phone", () => {
  it("lets the team on turn pick and tells the others who picks", () => {
    const foxes = projectQuizClient(choosing, { viewer: ben!, seats: demoSeats });
    expect(foxes.board).toMatchObject({ chooserName: "Foxes", isMyTurn: true, canPick: true });
    const owls = projectQuizClient(choosing, { viewer: ana!, seats: demoSeats });
    expect(owls.board).toMatchObject({ isMyTurn: false, canPick: false });
  });

  it("lets the host pick for anyone", () => {
    const owlsTurn = { ...choosing, board: { chooser: "owls", played: [] } };
    expect(projectQuizClient(owlsTurn, { viewer: host!, seats: demoSeats }).board?.canPick).toBe(
      true,
    );
    expect(projectQuizClient(owlsTurn, { viewer: ben!, seats: demoSeats }).board?.canPick).toBe(
      false,
    );
  });

  it("locks the board while a question is open", () => {
    const model = projectQuizClient(answering, { viewer: ben!, seats: demoSeats });
    expect(model.board?.canPick).toBe(false);
    expect(model.currentQuestion?.id).toBe("film-200");
  });

  it("counts a teammate's answer for the whole team", () => {
    const bigTeams = [{ id: "owls", name: "Owls", playerIds: [ana!, ben!] }];
    const answered: QuizView = {
      ...answering,
      teams: bigTeams,
      answers: [{ questionId: "film-200", userId: ana!, answeredAt: 1 }],
    };
    const model = projectQuizClient(answered, { viewer: ben!, seats: demoSeats });
    expect(model.answeredForMe).toBe(demoSeats[1]?.name);
    expect(model.answeredPlayerIds).toEqual([ana, ben]);
  });
});
