import { Arbitrary, Equal, Result, Schema } from "effect";
import { describe, it } from "vitest";
import { assertProperty } from "@partyround/game-core/testing";
import { Quiz } from "./definition";
import { QuizAction, QuizState } from "./schema";
import { actor, context, PLAYERS, planning, QUESTIONS } from "./fixtures.test-support";

const MAX_SCRIPT_LENGTH = 40;

const Player = Schema.Literals(PLAYERS);
const Command = Schema.Union([
  Schema.TaggedStruct("Random", { player: Player, action: QuizAction }),
  Schema.TaggedStruct("Helpful", { player: Player }),
]);
type Command = typeof Command.Type;

const helpfulAction = (state: QuizState): QuizAction => {
  if (state._tag === "Planning") return { _tag: "Configure", questions: QUESTIONS };
  if (state._tag === "RoundOver") return { _tag: "NextRound" };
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

const oneAnswerPerPlayer = (state: QuizState) => {
  if (state._tag === "Planning") return true;
  const keys = state.answers.map((answer) => `${answer.questionId}/${answer.userId}`);
  return new Set(keys).size === keys.length;
};

const indexInRange = (state: QuizState) =>
  state._tag !== "Answering" || state.index < state.questions.length;

const holdsInvariants = (state: QuizState) =>
  roundTrips(state) && leaksNoAnswerKey(state) && oneAnswerPerPlayer(state) && indexInRange(state);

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
