import { Result } from "effect";
import { describe, expect, it } from "vitest";
import type { QuizAction, QuizState } from "./schema";
import {
  answering,
  answerAll,
  choosing,
  apply,
  applyOk,
  HOST,
  NOW,
  planning,
  QUESTIONS,
  rejectionOf,
  roundOver,
} from "./fixtures.test-support";

const phases: Record<QuizState["_tag"], () => QuizState> = {
  Planning: planning,
  Choosing: choosing,
  Answering: answering,
  RoundOver: roundOver,
};

const actions: Record<QuizAction["_tag"], QuizAction> = {
  CreateTeams: { _tag: "CreateTeams", teams: [{ id: "t1", name: "Owls", playerIds: [HOST] }] },
  Configure: { _tag: "Configure", questions: QUESTIONS },
  PickCell: { _tag: "PickCell", questionId: "q1" },
  SubmitAnswer: { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["b"] },
  NextRound: { _tag: "NextRound" },
};

// Every phase × action pair, sent by the host.
const expectedOutcome: Record<QuizState["_tag"], Record<QuizAction["_tag"], string>> = {
  Planning: {
    CreateTeams: "Accepted",
    Configure: "Accepted",
    PickCell: "WrongPhase",
    SubmitAnswer: "WrongPhase",
    NextRound: "WrongPhase",
  },
  Choosing: {
    CreateTeams: "WrongPhase",
    Configure: "WrongPhase",
    PickCell: "Accepted",
    SubmitAnswer: "WrongPhase",
    NextRound: "WrongPhase",
  },
  Answering: {
    CreateTeams: "WrongPhase",
    Configure: "WrongPhase",
    PickCell: "WrongPhase",
    SubmitAnswer: "Accepted",
    NextRound: "WrongPhase",
  },
  RoundOver: {
    CreateTeams: "WrongPhase",
    Configure: "WrongPhase",
    PickCell: "WrongPhase",
    SubmitAnswer: "WrongPhase",
    NextRound: "Accepted",
  },
};

describe("Quiz transition", () => {
  for (const [phase, makeState] of Object.entries(phases)) {
    for (const [tag, action] of Object.entries(actions)) {
      it(`${phase} × ${tag}`, () => {
        const state = makeState();
        expect(rejectionOf(state, HOST, action)).toBe(expectedOutcome[state._tag][action._tag]);
      });
    }
  }

  it("keeps host-only actions for the host", () => {
    expect(rejectionOf(planning(), "ben", actions.Configure)).toBe("NotHost");
    expect(rejectionOf(planning(), "ben", actions.CreateTeams)).toBe("NotHost");
    expect(rejectionOf(roundOver(), "ben", actions.NextRound)).toBe("NotHost");
  });

  it("numbers the configured questions for the round", () => {
    const state = answering();
    if (state._tag !== "Answering") throw new Error("expected Answering");
    expect(state.questions.map((question) => [question.round, question.position])).toEqual([
      [1, 0],
      [1, 1],
    ]);
  });

  it("scores an answer and waits for the other players", () => {
    const step = Result.getOrThrow(apply(answering(), HOST, actions.SubmitAnswer));
    expect(step.state).toMatchObject({ _tag: "Answering", index: 0 });
    expect(step.events).toEqual([{ _tag: "AnswerSubmitted", playerId: HOST, questionId: "q1" }]);
    if (step.state._tag !== "Answering") throw new Error("expected Answering");
    expect(step.state.answers[0]).toMatchObject({ isCorrect: false, points: 0, answeredAt: NOW });
  });

  it("refuses a second answer and answers to other questions", () => {
    const answered = applyOk(answering(), HOST, actions.SubmitAnswer);
    expect(rejectionOf(answered, HOST, actions.SubmitAnswer)).toBe("AlreadyDone");
    const early = { _tag: "SubmitAnswer", questionId: "q2", textAnswer: "Paris" } as const;
    expect(rejectionOf(answering(), HOST, early)).toBe("Invalid");
    expect(rejectionOf(answering(), HOST, { ...early, questionId: "nope" })).toBe("NotFound");
  });

  it("ends the round after the last question with scored answers", () => {
    const state = roundOver();
    if (state._tag !== "RoundOver") throw new Error("expected RoundOver");
    expect(state.answers.map((answer) => [answer.questionId, answer.points])).toEqual([
      ["q1", 20],
      ["q1", 20],
      ["q2", 10],
      ["q2", 10],
    ]);
  });

  it("keeps teams into the next round and clears the questions", () => {
    const withTeams = applyOk(planning(), HOST, actions.CreateTeams);
    expect(withTeams).toMatchObject({ teams: [{ id: "t1" }] });
    expect(applyOk(roundOver(), HOST, actions.NextRound)).toEqual({
      _tag: "Planning",
      round: 2,
      teams: [],
    });
  });

  it("scores a correct answer with the question's points and a wrong one with 0", () => {
    const right = { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] } as const;
    const wrong = { ...right, selectedOptionIds: ["b"] };
    const afterRight = applyOk(answering(), HOST, right);
    const afterBoth = applyOk(afterRight, "ben", wrong);
    if (afterBoth._tag !== "Answering") throw new Error("expected Answering");
    expect(
      afterBoth.answers.map((answer) => [answer.userId, answer.isCorrect, answer.points]),
    ).toEqual([
      [HOST, true, 20],
      ["ben", false, 0],
    ]);
  });

  it("scores text answers trimmed and case-insensitively, keeping what was typed", () => {
    const onText = applyOk(answering(), HOST, actions.SubmitAnswer);
    const typed = applyOk(applyOk(onText, "ben", actions.SubmitAnswer), HOST, {
      _tag: "SubmitAnswer",
      questionId: "q2",
      selectedOptionIds: [],
      textAnswer: " PARIS ",
    });
    if (typed._tag !== "Answering") throw new Error("expected Answering");
    expect(typed.answers.at(-1)).toMatchObject({
      selectedOptionIds: ["paris"],
      textAnswer: " PARIS ",
      isCorrect: true,
      points: 10,
    });
  });

  it("scores a legacy text answer sent as the first selected option", () => {
    const onText = answerAll(answering(), actions.SubmitAnswer);
    const legacy = applyOk(onText, HOST, {
      _tag: "SubmitAnswer",
      questionId: "q2",
      selectedOptionIds: [" Paris "],
    });
    if (legacy._tag !== "Answering") throw new Error("expected Answering");
    expect(legacy.answers.at(-1)).toMatchObject({
      selectedOptionIds: ["paris"],
      textAnswer: " Paris ",
      isCorrect: true,
    });
  });

  it("sums each team's points when the round ends", () => {
    const teams = [
      { id: "t1", name: "Owls", playerIds: [HOST] },
      { id: "t2", name: "Foxes", playerIds: ["ben"] },
    ];
    const withTeams = applyOk(planning(), HOST, { _tag: "CreateTeams", teams });
    const running = applyOk(withTeams, HOST, { _tag: "Configure", questions: QUESTIONS });
    const right = { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] } as const;
    const first = applyOk(applyOk(running, HOST, right), "ben", {
      ...right,
      selectedOptionIds: [],
    });
    const text = { _tag: "SubmitAnswer", questionId: "q2", textAnswer: "paris" } as const;
    const last = Result.getOrThrow(apply(applyOk(first, HOST, text), "ben", text));
    expect(last.events.at(-1)).toEqual({
      _tag: "RoundEnded",
      round: 1,
      teamScores: [
        { teamId: "t1", score: 30 },
        { teamId: "t2", score: 10 },
      ],
    });
  });

  it("advances once every connected player answered, ignoring disconnected ones", () => {
    const connected = { players: [HOST] };
    const step = Result.getOrThrow(apply(answering(), HOST, actions.SubmitAnswer, connected));
    expect(step.state).toMatchObject({ _tag: "Answering", index: 1 });
    expect(step.events.at(-1)).toEqual({ _tag: "QuestionAdvanced", index: 1 });
  });
});
