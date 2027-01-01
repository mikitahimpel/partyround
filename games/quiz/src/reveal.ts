import {
  ANSWER_HOLD_MS,
  cancel,
  reject,
  schedule,
  step,
  type GameContext,
  type Transition,
} from "@partyround/game-sdk";
import { QuizAction, QuizEvent, QuizState, type ClosedBy, type Played } from "./schema";

type QuizTransition = Transition<QuizState, QuizEvent, QuizAction>;
type Answering = Extract<QuizState, { _tag: "Answering" }>;
type Revealed = Extract<QuizState, { _tag: "Revealed" }>;

/** One clock per quiz: only one question is open at a time. */
export const DEADLINE_TIMER_ID = "quiz:deadline";
const MS_PER_SECOND = 1000;

const questionAt = (state: Answering | Revealed) => state.questions[state.index];

/** A question opens to the table, with its clock running when the pack gave it a time limit. */
export const openQuestion = (
  state: Answering,
  events: ReadonlyArray<QuizEvent>,
  context: GameContext,
): QuizTransition => {
  const question = questionAt(state);
  const seconds = question?.timeLimit;
  if (question === undefined || seconds === undefined) return step(state, events);
  const deadline = schedule<QuizAction>(
    DEADLINE_TIMER_ID,
    context.now + seconds * MS_PER_SECOND,
    QuizAction.cases.TimeUp.make({ questionId: question.id }),
  );
  return step(state, events, [deadline]);
};

// The closed question joins the game's history with the answers it got, which no longer change.
const playedOf = (state: Answering): ReadonlyArray<Played> => {
  const question = questionAt(state);
  if (question === undefined) return [];
  const answers = state.answers.filter((answer) => answer.questionId === question.id);
  return [{ round: state.round, question, answers }];
};

/** The question closes and its answer is shown until the host moves on, for a while at least. */
export const revealQuestion = (
  state: Answering,
  events: ReadonlyArray<QuizEvent>,
  closedBy: ClosedBy,
  now: number,
): QuizTransition => {
  const { _tag: _open, ...question } = state;
  const heldUntil = now + ANSWER_HOLD_MS;
  const history = [...(state.history ?? []), ...playedOf(state)];
  const revealed = QuizState.cases.Revealed.make({ ...question, history, heldUntil });
  const questionId = questionAt(state)?.id ?? "";
  return step(
    revealed,
    [...events, QuizEvent.cases.QuestionRevealed.make({ questionId, closedBy })],
    [cancel(DEADLINE_TIMER_ID)],
  );
};

// A clock that fires after its question closed (everyone answered just before) is stale.
export const timeUp = (state: QuizState, questionId: string, now: number): QuizTransition => {
  if (state._tag !== "Answering") return reject("WrongPhase", "No question is open");
  if (questionAt(state)?.id !== questionId)
    return reject("Invalid", "A stale question clock fired");
  return revealQuestion(state, [], "time", now);
};

/** The revealed question as it was while open, for the step that follows it. */
export const closedQuestion = (state: Revealed): Answering => {
  const { _tag: _revealed, heldUntil: _heldUntil, ...question } = state;
  return QuizState.cases.Answering.make(question);
};
