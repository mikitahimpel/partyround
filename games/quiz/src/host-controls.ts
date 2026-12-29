import { hostGameStep, type HostControls, primaryControl, waitingOn } from "@partyround/game-sdk";
import type { QuizAction } from "./schema";
import type { QuizView } from "./view";

const CHOOSE_PACK = {
  en: "Choose a pack on your phone to set up the questions",
  ru: "Выберите пак на телефоне, чтобы задать вопросы",
};
const ANSWERING = {
  en: "Players answer on their phones",
  ru: "Игроки отвечают на телефонах",
};
const NEXT_ROUND = { en: "Next round", ru: "Следующий раунд" };

/** The quiz moves on by itself while phones answer; the host steps in between rounds. */
export const quizHostControls = (view: Pick<QuizView, "_tag">): HostControls<QuizAction> => {
  if (view._tag === "Planning") return waitingOn(CHOOSE_PACK);
  if (view._tag === "Answering") return waitingOn(ANSWERING);
  const nextRound = primaryControl(
    "next-round",
    NEXT_ROUND,
    hostGameStep<QuizAction>({ _tag: "NextRound" }),
  );
  return { actions: [nextRound], picks: [], note: null };
};
