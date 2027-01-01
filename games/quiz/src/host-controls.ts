import {
  gridCellKey,
  heldControl,
  hostGameStep,
  type HostControls,
  type HostPick,
  primaryControl,
  secondaryControl,
  waitingOn,
} from "@partyround/game-sdk";
import { boardColumns, currentStage, pointsOf, stageQuestions } from "./board";
import { QuizAction } from "./schema";
import type { QuizView } from "./view";

const CHOOSE_PACK = {
  en: "Choose a pack on your phone to set up the questions",
  ru: "Выбери пак на телефоне, чтобы задать вопросы",
};
const ANSWERING = {
  en: "Players answer on their phones",
  ru: "Игроки отвечают на телефонах",
};
const PICKING = {
  en: "The team picks from the topic grid on their phones, or pick here with the remote",
  ru: "Команда выбирает вопрос в сетке тем на телефонах, или выбери его здесь пультом",
};
const OTHER_THEME = { en: "Other", ru: "Другое" };
const NEXT_ROUND = { en: "Next round", ru: "Следующий раунд" };
const NEXT_QUESTION = { en: "Next question", ru: "Следующий вопрос" };
const SHOW_RESULTS = { en: "Round results", ru: "Итоги раунда" };
const BACK_TO_BOARD = { en: "Back to the topic grid", ru: "К сетке тем" };
const CLOSE_QUESTION = { en: "Show the answer", ru: "Показать ответ" };

const CLOSE_CONFIRM = {
  title: { en: "Show the answer now?", ru: "Показать ответ сейчас?" },
  message: {
    en: "Whoever has not answered yet gets no points for this question.",
    ru: "Кто ещё не ответил, не получит очков за этот вопрос.",
  },
  action: CLOSE_QUESTION,
};

/** The view slice the controls read: the phase, and where a shown answer leads. */
type HostView =
  | Exclude<QuizView, { _tag: "Revealed" }>
  | Pick<
      Extract<QuizView, { _tag: "Revealed" }>,
      "_tag" | "index" | "questions" | "board" | "heldUntil"
    >;

type Choosing = Extract<HostView, { _tag: "Choosing" }>;

// The host may pick for the side whose turn it is, from the TV the board is on. The keys follow
// the board's Grid: a column per theme, a row per price, the current pack round only.
const boardPicks = (view: Choosing): ReadonlyArray<HostPick<QuizAction>> => {
  const stage = currentStage(view.questions, view.board.played) ?? 1;
  const columns = boardColumns(stageQuestions(view.questions, stage));
  return columns.flatMap((column, columnIndex) =>
    column.questions.flatMap((question, row) => {
      if (view.board.played.includes(question.id)) return [];
      const points = pointsOf(question);
      const theme = column.category === undefined ? OTHER_THEME : null;
      const label = {
        en: `${theme?.en ?? column.category} · ${points}`,
        ru: `${theme?.ru ?? column.category} · ${points}`,
      };
      const step = hostGameStep(QuizAction.cases.PickCell.make({ questionId: question.id }));
      return [{ key: gridCellKey(columnIndex, row), label, step }];
    }),
  );
};

const afterRevealLabel = (view: Extract<HostView, { _tag: "Revealed" }>) => {
  if (view.board !== undefined) return BACK_TO_BOARD;
  return view.index + 1 < view.questions.length ? NEXT_QUESTION : SHOW_RESULTS;
};

/**
 * Phones answer on their own; the host may close a question early for someone who dropped out,
 * and moves the table on from each shown answer and between rounds.
 */
export const quizHostControls = (view: HostView): HostControls<QuizAction> => {
  if (view._tag === "Planning") return waitingOn(CHOOSE_PACK);
  if (view._tag === "Choosing") return { actions: [], picks: boardPicks(view), note: PICKING };
  if (view._tag === "Answering") {
    const close = secondaryControl(
      "close-question",
      CLOSE_QUESTION,
      hostGameStep(QuizAction.cases.CloseQuestion.make({})),
      CLOSE_CONFIRM,
    );
    return { actions: [close], picks: [], note: ANSWERING };
  }
  if (view._tag === "Revealed") {
    const next = primaryControl(
      "next-question",
      afterRevealLabel(view),
      hostGameStep(QuizAction.cases.NextQuestion.make({})),
    );
    const skip = hostGameStep(QuizAction.cases.NextQuestion.make({ early: true }));
    return { actions: [heldControl(next, view.heldUntil, skip)], picks: [], note: null };
  }
  const nextRound = primaryControl(
    "next-round",
    NEXT_ROUND,
    hostGameStep(QuizAction.cases.NextRound.make({})),
  );
  const skip = hostGameStep(QuizAction.cases.NextRound.make({ early: true }));
  return { actions: [heldControl(nextRound, view.heldUntil, skip)], picks: [], note: null };
};
