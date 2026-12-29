import { Arbitrary, Equal, Result, Schema } from "effect";
import { describe, it } from "vitest";
import { assertProperty } from "@partyround/game-sdk/testing";
import { Quiz } from "./definition";
import { QuizAction, QuizState } from "./schema";
import { currentStage, sideOf, stageQuestions } from "./board";
import { actor, context, PLAYERS, planning, QUESTIONS } from "./fixtures.test-support";

const MAX_SCRIPT_LENGTH = 40;

const Player = Schema.Literals(PLAYERS);
const Command = Schema.Union([
  Schema.TaggedStruct("Random", { player: Player, action: QuizAction }),
  Schema.TaggedStruct("Helpful", { player: Player }),
]);
type Command = typeof Command.Type;

type Choosing = Extract<QuizState, { _tag: "Choosing" }>;

const firstCell = (state: Choosing) => {
  const stage = currentStage(state.questions, state.board.played) ?? 0;
  const open = stageQuestions(state.questions, stage);
  return open.find((question) => !state.board.played.includes(question.id))?.id ?? "";
};

// Odd rounds play a plain quiz, even ones a board, so scripts walk through both.
const helpfulAction = (state: QuizState): QuizAction => {
  if (state._tag === "Planning") {
    return { _tag: "Configure", questions: QUESTIONS, board: state.round % 2 === 0 };
  }
  if (state._tag === "RoundOver") return { _tag: "NextRound" };
  if (state._tag === "Revealed") return { _tag: "NextQuestion" };
  if (state._tag === "Choosing") return { _tag: "PickCell", questionId: firstCell(state) };
  const questionId = state.questions[state.index]?.id ?? "";
  return { _tag: "SubmitAnswer", questionId, selectedOptionIds: ["a"] };
};

const actionFor = (state: QuizState, command: Command) =>
  command._tag === "Random" ? command.action : helpfulAction(state);

const roundTrips = (state: QuizState) => {
  const encoded = Schema.encodeSync(QuizState)(state);
  return Equal.equals(Schema.decodeUnknownSync(QuizState)(encoded), state);
};

const leaksNoAnswerKey = (state: QuizState) =>
  PLAYERS.every(
    (player) => !JSON.stringify(Quiz.projectPlayer(state, player)).includes("correctAnswers"),
  );

// A team answers once per question, a player without a team once for themselves.
const oneAnswerPerSide = (state: QuizState) => {
  if (state._tag === "Planning") return true;
  const sides = state.answers.map((answer) => sideOf(state.teams, answer.userId));
  const keys = state.answers.map((answer, at) => `${answer.questionId}/${sides[at]}`);
  return new Set(keys).size === keys.length;
};

const indexInRange = (state: QuizState) =>
  (state._tag !== "Answering" && state._tag !== "Revealed") || state.index < state.questions.length;

const playsKnownQuestions = (state: QuizState) => {
  if (state._tag === "Planning" || state.board === undefined) return true;
  const ids = state.questions.map((question) => question.id);
  const played = state.board.played;
  return new Set(played).size === played.length && played.every((id) => ids.includes(id));
};

const holdsInvariants = (state: QuizState) =>
  roundTrips(state) &&
  leaksNoAnswerKey(state) &&
  oneAnswerPerSide(state) &&
  indexInRange(state) &&
  playsKnownQuestions(state);

const runScript = (script: ReadonlyArray<Command>) => {
  let state = planning();
  for (const command of script) {
    const intent = { actor: actor(command.player), action: actionFor(state, command) };
    const result = Quiz.transition(state, intent, context());
    const next = Result.isSuccess(result) ? result.success.state : state;
    if (next.round < state.round || !holdsInvariants(next)) return false;
    state = next;
  }
  return true;
};

describe("Quiz properties", () => {
  it("keeps its invariants over any sequence of actions", async () => {
    const scripts = Arbitrary.array(Arbitrary.schema(Command), { maxLength: MAX_SCRIPT_LENGTH });
    await assertProperty(scripts, runScript, { runs: 100 });
  });
});
