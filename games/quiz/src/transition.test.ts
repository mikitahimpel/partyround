import { Result } from "effect";
import { ANSWER_HOLD_MS } from "@partyround/game-sdk";
import { describe, expect, it } from "vitest";
import { Quiz } from "./definition";
import type { QuizAction, QuizState } from "./schema";
import {
  AFTER_ANSWER_HOLD,
  AFTER_RESULTS_HOLD,
  answering,
  answerAll,
  context,
  choosing,
  apply,
  applyOk,
  HOST,
  NOW,
  nextQuestion,
  onSecond,
  planning,
  QUESTIONS,
  rejectionOf,
  revealed,
  roundOver,
} from "./fixtures.test-support";
import { DEADLINE_TIMER_ID } from "./reveal";

const afterAnswer = { now: AFTER_ANSWER_HOLD };

const expectTag = <Tag extends QuizState["_tag"]>(state: QuizState, tag: Tag) => {
  if (state._tag !== tag) throw new Error(`expected ${tag}, got ${state._tag}`);
  return state as Extract<QuizState, { _tag: Tag }>;
};
const afterResults = { now: AFTER_RESULTS_HOLD };

const phases: Record<QuizState["_tag"], () => QuizState> = {
  Planning: planning,
  Choosing: choosing,
  Answering: answering,
  Revealed: revealed,
  RoundOver: roundOver,
};

const actions: Record<QuizAction["_tag"], QuizAction> = {
  CreateTeams: { _tag: "CreateTeams", teams: [{ id: "t1", name: "Owls", playerIds: [HOST] }] },
  Configure: { _tag: "Configure", questions: QUESTIONS },
  PickCell: { _tag: "PickCell", questionId: "q1" },
  SubmitAnswer: { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["b"] },
  CloseQuestion: { _tag: "CloseQuestion" },
  NextQuestion: { _tag: "NextQuestion" },
  NextRound: { _tag: "NextRound" },
  TimeUp: { _tag: "TimeUp", questionId: "q1" },
};

// Every phase × action pair, sent by the host.
const expectedOutcome: Record<QuizState["_tag"], Record<QuizAction["_tag"], string>> = {
  Planning: {
    CreateTeams: "Accepted",
    Configure: "Accepted",
    PickCell: "WrongPhase",
    SubmitAnswer: "WrongPhase",
    CloseQuestion: "WrongPhase",
    NextQuestion: "WrongPhase",
    NextRound: "WrongPhase",
    TimeUp: "Invalid",
  },
  Choosing: {
    CreateTeams: "WrongPhase",
    Configure: "WrongPhase",
    PickCell: "Accepted",
    SubmitAnswer: "WrongPhase",
    CloseQuestion: "WrongPhase",
    NextQuestion: "WrongPhase",
    NextRound: "WrongPhase",
    TimeUp: "Invalid",
  },
  Answering: {
    CreateTeams: "WrongPhase",
    Configure: "WrongPhase",
    PickCell: "WrongPhase",
    SubmitAnswer: "Accepted",
    CloseQuestion: "Accepted",
    NextQuestion: "WrongPhase",
    NextRound: "WrongPhase",
    TimeUp: "Invalid",
  },
  Revealed: {
    CreateTeams: "WrongPhase",
    Configure: "WrongPhase",
    PickCell: "WrongPhase",
    SubmitAnswer: "WrongPhase",
    CloseQuestion: "WrongPhase",
    // Sent the moment the answer shows: it stays up a while first (see the hold tests below).
    NextQuestion: "Invalid",
    NextRound: "WrongPhase",
    TimeUp: "Invalid",
  },
  RoundOver: {
    CreateTeams: "WrongPhase",
    Configure: "WrongPhase",
    PickCell: "WrongPhase",
    SubmitAnswer: "WrongPhase",
    CloseQuestion: "WrongPhase",
    NextQuestion: "WrongPhase",
    NextRound: "Invalid",
    TimeUp: "Invalid",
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
    expect(rejectionOf(revealed(), "ben", actions.NextQuestion)).toBe("NotHost");
    expect(rejectionOf(answering(), "ben", actions.CloseQuestion)).toBe("NotHost");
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

  it("keeps teams and points into the next round and clears the questions", () => {
    const withTeams = applyOk(planning(), HOST, actions.CreateTeams);
    expect(withTeams).toMatchObject({ teams: [{ id: "t1" }] });
    const { history, ...planned } = expectTag(
      applyOk(roundOver(), HOST, actions.NextRound, afterResults),
      "Planning",
    );
    expect(planned).toEqual({
      _tag: "Planning",
      round: 2,
      teams: [],
      earlier: {
        questions: 2,
        scores: [
          { playerId: HOST, points: 30, correct: 2 },
          { playerId: "ben", points: 30, correct: 2 },
        ],
      },
    });
    expect(history?.map((played) => played.question.id)).toEqual(["q1", "q2"]);
  });

  it("keeps every shown question with its round and its answers, across rounds", () => {
    const shown = expectTag(revealed(), "Revealed");
    expect(shown.history).toEqual([
      { round: 1, question: { ...QUESTIONS[0], round: 1, position: 0 }, answers: shown.answers },
    ]);
    const next = applyOk(roundOver(), HOST, actions.NextRound, afterResults);
    const second = applyOk(next, HOST, actions.Configure);
    const again = applyOk(second, HOST, { _tag: "CloseQuestion" });
    const kept = expectTag(again, "Revealed").history ?? [];
    expect(kept.map((played) => [played.round, played.question.id])).toEqual([
      [1, "q1"],
      [1, "q2"],
      [2, "q1"],
    ]);
    expect(kept.at(-1)?.answers).toEqual([]);
  });

  it("keeps nothing for a question still open", () => {
    expect(expectTag(answering(), "Answering").history).toBeUndefined();
    expect(expectTag(onSecond(), "Answering").history).toHaveLength(1);
  });

  it("scores a correct answer with the question's points and a wrong one with 0", () => {
    const right = { _tag: "SubmitAnswer", questionId: "q1", selectedOptionIds: ["a"] } as const;
    const wrong = { ...right, selectedOptionIds: ["b"] };
    const afterRight = applyOk(answering(), HOST, right);
    const afterBoth = applyOk(afterRight, "ben", wrong);
    if (afterBoth._tag !== "Revealed") throw new Error("expected Revealed");
    expect(
      afterBoth.answers.map((answer) => [answer.userId, answer.isCorrect, answer.points]),
    ).toEqual([
      [HOST, true, 20],
      ["ben", false, 0],
    ]);
  });

  it("scores text answers trimmed and case-insensitively, keeping what was typed", () => {
    const typed = applyOk(onSecond(), HOST, {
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
    const legacy = applyOk(onSecond(), HOST, {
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
    const second = nextQuestion(first);
    const shown = applyOk(applyOk(second, HOST, text), "ben", text);
    const last = Result.getOrThrow(apply(shown, HOST, { _tag: "NextQuestion" }, afterAnswer));
    expect(last.events.at(-1)).toEqual({
      _tag: "RoundEnded",
      round: 1,
      teamScores: [
        { teamId: "t1", score: 30 },
        { teamId: "t2", score: 10 },
      ],
    });
  });

  it("shows the answer once every connected player answered, ignoring disconnected ones", () => {
    const connected = { players: [HOST] };
    const step = Result.getOrThrow(apply(answering(), HOST, actions.SubmitAnswer, connected));
    expect(step.state).toMatchObject({ _tag: "Revealed", index: 0 });
    expect(step.events.at(-1)).toEqual({
      _tag: "QuestionRevealed",
      questionId: "q1",
      closedBy: "answered",
    });
    expect(step.timers).toEqual([{ _tag: "Cancel", id: DEADLINE_TIMER_ID }]);
  });

  it("moves on from a shown answer to the next question only when the host says so", () => {
    const step = Result.getOrThrow(apply(revealed(), HOST, actions.NextQuestion, afterAnswer));
    expect(step.state).toMatchObject({ _tag: "Answering", index: 1 });
    expect(step.events).toEqual([{ _tag: "QuestionAdvanced", index: 1 }]);
  });

  it("keeps a shown answer up for the hold, unless the host holds the button down", () => {
    const shown = revealed();
    expect(shown).toMatchObject({ _tag: "Revealed", heldUntil: NOW + ANSWER_HOLD_MS });
    const justBefore = { now: NOW + ANSWER_HOLD_MS - 1 };
    expect(rejectionOf(shown, HOST, actions.NextQuestion, justBefore)).toBe("Invalid");
    const early = { _tag: "NextQuestion", early: true } as const;
    expect(applyOk(shown, HOST, early)).toMatchObject({ _tag: "Answering", index: 1 });
    expect(applyOk(shown, HOST, actions.NextQuestion, afterAnswer)).not.toHaveProperty("heldUntil");
  });

  it("keeps a round's results up longer than an answer", () => {
    const over = roundOver();
    expect(over).toMatchObject({ _tag: "RoundOver", heldUntil: AFTER_RESULTS_HOLD });
    const afterAnAnswerHold = { now: AFTER_ANSWER_HOLD + ANSWER_HOLD_MS };
    expect(rejectionOf(over, HOST, actions.NextRound, afterAnAnswerHold)).toBe("Invalid");
    const early = { _tag: "NextRound", early: true } as const;
    expect(applyOk(over, HOST, early)).toMatchObject({ _tag: "Planning", round: 2 });
  });

  it("moves on at once from a game saved before answers were held", () => {
    const shown = revealed();
    if (shown._tag !== "Revealed") throw new Error("expected Revealed");
    const { heldUntil: _heldUntil, ...saved } = shown;
    expect(rejectionOf(saved, HOST, actions.NextQuestion)).toBe("Accepted");
  });

  it("lets the host close a question nobody can finish", () => {
    const step = Result.getOrThrow(apply(answering(), HOST, actions.CloseQuestion));
    expect(step.state).toMatchObject({ _tag: "Revealed", index: 0, answers: [] });
    expect(step.events).toEqual([{ _tag: "QuestionRevealed", questionId: "q1", closedBy: "host" }]);
  });
});

describe("Quiz question clock", () => {
  const TIME_LIMIT_SECONDS = 30;
  const timed = QUESTIONS.map((question) => ({ ...question, timeLimit: TIME_LIMIT_SECONDS }));
  const timer = { _tag: "Timer" } as const;
  const timeUp = (questionId: string) => ({ _tag: "TimeUp", questionId }) as const;
  const configureTimed = () =>
    Result.getOrThrow(apply(planning(), HOST, { _tag: "Configure", questions: timed }));

  it("starts a question's clock when it opens, if the pack gave it a time limit", () => {
    expect(configureTimed().timers).toEqual([
      {
        _tag: "Schedule",
        id: DEADLINE_TIMER_ID,
        at: NOW + TIME_LIMIT_SECONDS * 1000,
        input: timeUp("q1"),
      },
    ]);
    expect(
      Result.getOrThrow(apply(planning(), HOST, { _tag: "Configure", questions: QUESTIONS }))
        .timers,
    ).toEqual([]);
  });

  it("shows the answer when the time runs out, with the answers given so far", () => {
    const open = applyOk(configureTimed().state, HOST, actions.SubmitAnswer);
    const step = Result.getOrThrow(
      Quiz.transition(open, { actor: timer, action: timeUp("q1") }, context()),
    );
    expect(step.state).toMatchObject({ _tag: "Revealed", index: 0 });
    expect(step.events).toEqual([{ _tag: "QuestionRevealed", questionId: "q1", closedBy: "time" }]);
  });

  it("ignores a clock that fires after its question closed, and refuses it from a player", () => {
    const shown = answerAll(configureTimed().state, actions.SubmitAnswer);
    const late = Quiz.transition(shown, { actor: timer, action: timeUp("q1") }, context());
    expect(Result.isFailure(late)).toBe(true);
    expect(rejectionOf(configureTimed().state, HOST, timeUp("q1"))).toBe("Invalid");
  });

  it("starts the next question's clock when the host moves on", () => {
    const shown = answerAll(configureTimed().state, actions.SubmitAnswer);
    const step = Result.getOrThrow(apply(shown, HOST, actions.NextQuestion, afterAnswer));
    expect(step.timers).toMatchObject([{ _tag: "Schedule", input: timeUp("q2") }]);
  });
});
