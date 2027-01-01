import { Result } from "effect";
import { describe, expect, it } from "vitest";
import type { QuizQuestion, QuizTeam } from "@partyround/schema";
import { boardColumns, boardPoints, currentStage, nextSide, sidesOf } from "./board";
import {
  AFTER_ANSWER_HOLD,
  AFTER_RESULTS_HOLD,
  apply,
  HOST,
  NOW,
  planning,
} from "./fixtures.test-support";
import type { QuizAction, QuizState } from "./schema";

const question = (
  id: string,
  category: string,
  points: number,
  round: number = 1,
): QuizQuestion => ({
  id,
  question: `${category} for ${points}`,
  controlType: "single-select",
  options: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  correctAnswers: ["a"],
  difficulty: "easy",
  category,
  points,
  round,
});

// Two themes of two questions in round 1, one question in round 2, listed out of order.
const BOARD: ReadonlyArray<QuizQuestion> = [
  question("film-200", "Film", 200),
  question("film-100", "Film", 100),
  question("music-100", "Music", 100),
  question("music-200", "Music", 200),
  question("final", "Finale", 500, 2),
];

// Uneven teams: three Owls against four Foxes.
const OWLS: QuizTeam = { id: "owls", name: "Owls", playerIds: [HOST, "oleg", "olga"] };
const FOXES: QuizTeam = { id: "foxes", name: "Foxes", playerIds: ["fay", "fil", "fox", "fyo"] };
const TABLE = [...OWLS.playerIds, ...FOXES.playerIds];

const right = (questionId: string): QuizAction => ({
  _tag: "SubmitAnswer",
  questionId,
  selectedOptionIds: ["a"],
});
const pick = (questionId: string): QuizAction => ({ _tag: "PickCell", questionId });
const NEXT: QuizAction = { _tag: "NextQuestion" };

// Every other move is made at NOW, so the host moving on then comes after the hold it ends.
const momentOf = (action: QuizAction) => {
  if (action._tag === "NextQuestion") return AFTER_ANSWER_HOLD;
  if (action._tag === "NextRound") return AFTER_RESULTS_HOLD;
  return NOW;
};

const run = (state: QuizState, playerId: string, action: QuizAction, players = TABLE) =>
  Result.getOrThrow(apply(state, playerId, action, { players, now: momentOf(action) }));

const play = (state: QuizState, playerId: string, action: QuizAction, players = TABLE) =>
  run(state, playerId, action, players).state;

const reasonOf = (state: QuizState, playerId: string, action: QuizAction, players = TABLE) => {
  const result = apply(state, playerId, action, { players });
  return Result.isFailure(result) ? result.failure.reason : "Accepted";
};

const withTeams = (board: boolean, questions: ReadonlyArray<QuizQuestion> = BOARD) => {
  const teamed = play(planning(), HOST, { _tag: "CreateTeams", teams: [OWLS, FOXES] });
  return play(teamed, HOST, { _tag: "Configure", questions, board });
};

const solo = () => play(planning(), HOST, { _tag: "Configure", questions: BOARD, board: true });

const scoreOf = (state: QuizState, teamId: string) => {
  if (state._tag === "Planning") return 0;
  const team = state.teams.find((candidate) => candidate.id === teamId);
  return state.answers
    .filter((answer) => team?.playerIds.includes(answer.userId))
    .reduce((sum, answer) => sum + answer.points, 0);
};

describe("board rules", () => {
  it("lays out a column per theme, cheapest first, in the order themes appear", () => {
    const columns = boardColumns(BOARD.slice(0, 4));
    expect(columns.map((column) => column.category)).toEqual(["Film", "Music"]);
    expect(columns[0]?.questions.map((entry) => entry.id)).toEqual(["film-100", "film-200"]);
  });

  it("shows the earliest pack round that still has questions", () => {
    expect(currentStage(BOARD, [])).toBe(1);
    expect(currentStage(BOARD, ["film-100", "film-200", "music-100", "music-200"])).toBe(2);
    expect(
      currentStage(
        BOARD,
        BOARD.map((entry) => entry.id),
      ),
    ).toBeUndefined();
  });

  it("takes turns by team when there are teams and by player otherwise", () => {
    expect(sidesOf([OWLS, FOXES], TABLE)).toEqual(["owls", "foxes"]);
    expect(sidesOf([], ["ana", "ben"])).toEqual(["ana", "ben"]);
    expect(nextSide(["owls", "foxes"], "foxes")).toBe("owls");
    expect(nextSide(["owls", "foxes"], "gone")).toBe("owls");
  });

  it("pays full value on your own pick and half otherwise", () => {
    expect(boardPoints(300, true)).toBe(300);
    expect(boardPoints(300, false)).toBe(150);
    expect(boardPoints(25, false)).toBe(12);
  });
});

describe("board round", () => {
  it("starts with the first team to pick and nothing played", () => {
    expect(withTeams(true)).toMatchObject({
      _tag: "Choosing",
      board: { chooser: "owls", played: [] },
    });
  });

  it("lets only the side on turn, or the host, pick", () => {
    const board = withTeams(true);
    expect(reasonOf(board, "fay", pick("film-100"))).toBe("NotYourTurn");
    expect(reasonOf(board, "oleg", pick("film-100"))).toBe("Accepted");
    expect(reasonOf(board, HOST, pick("film-100"))).toBe("Accepted");
  });

  it("refuses squares from a later round and unknown ones", () => {
    const board = withTeams(true);
    expect(reasonOf(board, "oleg", pick("final"))).toBe("Invalid");
    expect(reasonOf(board, "oleg", pick("nope"))).toBe("NotFound");
  });

  it("opens the picked question to everyone", () => {
    const step = run(withTeams(true), "oleg", pick("music-200"));
    expect(step.state).toMatchObject({
      _tag: "Answering",
      index: 3,
      board: { chooser: "owls", played: ["music-200"] },
    });
    expect(step.events).toEqual([{ _tag: "CellPicked", questionId: "music-200", chooser: "owls" }]);
  });

  it("closes the square, scores once per team and passes the pick on", () => {
    const open = play(withTeams(true), "oleg", pick("film-200"));
    const owlsDone = play(open, "olga", right("film-200"));
    expect(reasonOf(owlsDone, HOST, right("film-200"))).toBe("AlreadyDone");
    const shown = play(owlsDone, "fil", right("film-200"));
    expect(shown).toMatchObject({ _tag: "Revealed", board: { chooser: "owls" } });
    const closed = play(shown, HOST, NEXT);
    expect(closed).toMatchObject({
      _tag: "Choosing",
      board: { chooser: "foxes", played: ["film-200"] },
    });
    expect(scoreOf(closed, "owls")).toBe(200);
    expect(scoreOf(closed, "foxes")).toBe(100);
  });

  it("ends the round when its board is empty, then plays the next pack round", () => {
    let state = withTeams(true);
    for (const id of ["film-100", "film-200", "music-100", "music-200"]) {
      if (state._tag === "Choosing") state = play(state, HOST, pick(id));
      state = play(play(play(state, HOST, right(id)), "fay", right(id)), HOST, NEXT);
    }
    expect(state).toMatchObject({ _tag: "RoundOver", round: 1 });
    const next = play(state, HOST, { _tag: "NextRound" });
    expect(next).toMatchObject({ _tag: "Answering", round: 2, board: { chooser: "owls" } });
    const wrong: QuizAction = {
      _tag: "SubmitAnswer",
      questionId: "final",
      selectedOptionIds: ["b"],
    };
    const opened = play(next, HOST, right("final"));
    const final = play(play(opened, "fyo", wrong), HOST, NEXT);
    expect(final).toMatchObject({ _tag: "RoundOver", round: 2 });
    expect(play(final, HOST, { _tag: "NextRound" })).toMatchObject({ _tag: "Planning", round: 3 });
  });

  it("opens the last cell of the board by itself, for the side on turn", () => {
    let state = withTeams(true);
    for (const id of ["film-100", "film-200", "music-100"]) {
      state = play(state, HOST, pick(id));
      state = play(play(play(state, HOST, right(id)), "fay", right(id)), HOST, NEXT);
    }
    expect(state).toMatchObject({
      _tag: "Answering",
      index: 3,
      board: { chooser: "foxes", played: ["film-100", "film-200", "music-100", "music-200"] },
    });
  });

  it("reports the forced pick as a picked cell", () => {
    let state = withTeams(true);
    for (const id of ["film-100", "film-200"]) {
      state = play(state, HOST, pick(id));
      state = play(play(play(state, HOST, right(id)), "fay", right(id)), HOST, NEXT);
    }
    state = play(state, HOST, pick("music-100"));
    state = play(play(state, HOST, right("music-100")), "fay", right("music-100"));
    const closed = run(state, HOST, NEXT);
    expect(closed.events).toEqual([
      { _tag: "CellPicked", questionId: "music-200", chooser: "foxes" },
    ]);
  });

  it("opens a one-question board at once", () => {
    const state = withTeams(true, BOARD.slice(4));
    expect(state).toMatchObject({ _tag: "Answering", board: { played: ["final"] } });
  });

  it("takes turns player by player without teams", () => {
    const players = ["ana", "ben"];
    const open = play(solo(), "ana", pick("film-100"), players);
    expect(reasonOf(solo(), "ben", pick("film-100"), players)).toBe("NotYourTurn");
    const shown = play(
      play(open, "ana", right("film-100"), players),
      "ben",
      right("film-100"),
      players,
    );
    const closed = play(shown, "ana", NEXT, players);
    expect(closed).toMatchObject({ _tag: "Choosing", board: { chooser: "ben" } });
    if (closed._tag !== "Choosing") throw new Error("expected Choosing");
    expect(closed.answers.map((answer) => answer.points)).toEqual([100, 50]);
  });
});

describe("uneven teams", () => {
  const twoQuestions = BOARD.slice(0, 2);

  it("scores a team of four no higher than a team of three in a plain quiz", () => {
    let state = withTeams(false, twoQuestions);
    for (const id of ["film-200", "film-100"]) {
      state = play(state, "olga", right(id));
      expect(reasonOf(state, "oleg", right(id))).toBe("AlreadyDone");
      state = play(play(state, "fox", right(id)), HOST, NEXT);
    }
    expect(state._tag).toBe("RoundOver");
    expect(scoreOf(state, "owls")).toBe(300);
    expect(scoreOf(state, "foxes")).toBe(300);
  });

  it("reports one score per team when the round ends", () => {
    const step = run(withTeams(false, BOARD.slice(0, 1)), "olga", right("film-200"));
    const shown = run(step.state, "fyo", right("film-200"));
    const last = run(shown.state, HOST, NEXT);
    expect(last.events.at(-1)).toEqual({
      _tag: "RoundEnded",
      round: 1,
      teamScores: [
        { teamId: "owls", score: 200 },
        { teamId: "foxes", score: 200 },
      ],
    });
  });
});
