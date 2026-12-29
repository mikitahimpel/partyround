import {
  hostGameStep,
  type HostControl,
  type HostControls,
  primaryControl,
  waitingOn,
} from "@partyround/game-sdk";
import { SignalAction } from "./schema/action";
import type { SignalView } from "./view/view-schema";

const SENDING = {
  en: "The sender picks clues on their phone",
  ru: "Загадывающий выбирает подсказки на телефоне",
};
const REVEALING = {
  en: "Players lock their guesses on their phones",
  ru: "Игроки фиксируют догадки на телефонах",
};
const BEGIN = { en: "Begin", ru: "Начать" };
const NEXT_ROUND = { en: "Next round", ru: "Следующий раунд" };
const PLAY_AGAIN = { en: "Play again", ru: "Сыграть ещё" };

const only = (control: HostControl<SignalAction>): HostControls<SignalAction> => ({
  actions: [control],
  picks: [],
  note: null,
});

const step = (action: SignalAction) => hostGameStep(action);

/** The clock runs the rounds; the host begins, moves to the next round and plays again. */
export const signalHostControls = (view: Pick<SignalView, "_tag">): HostControls<SignalAction> => {
  switch (view._tag) {
    case "Choosing":
      return only(primaryControl("begin", BEGIN, step(SignalAction.cases.Begin.make({}))));
    case "Sending":
      return waitingOn(SENDING);
    case "Revealing":
      return waitingOn(REVEALING);
    case "RoundOver":
      return only(
        primaryControl("next-round", NEXT_ROUND, step(SignalAction.cases.NextRound.make({}))),
      );
    case "GameOver":
      return only(
        primaryControl("play-again", PLAY_AGAIN, step(SignalAction.cases.PlayAgain.make({}))),
      );
  }
};
