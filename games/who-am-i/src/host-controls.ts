import {
  heldControl,
  hostGameStep,
  type HostControls,
  primaryControl,
  waitingOn,
} from "@partyround/game-sdk";
import { WhoAmIAction } from "./schema";
import type { WhoAmIView } from "./view";

const WRITING = {
  en: "Players write roles on their phones",
  ru: "Игроки пишут роли на телефонах",
};
const GUESSING = {
  en: "The player whose turn it is guesses on their phone",
  ru: "Чей ход, тот и угадывает на телефоне",
};
const NEXT_ROUND = { en: "Next round", ru: "Следующий раунд" };

type HostView =
  | { readonly _tag: "Writing" }
  | { readonly _tag: "Guessing" }
  | Pick<Extract<WhoAmIView, { _tag: "RoundOver" }>, "_tag" | "heldUntil">;

/** Players write and guess on their phones; the host starts the next round. */
export const whoAmIHostControls = (view: HostView): HostControls<WhoAmIAction> => {
  if (view._tag === "Writing") return waitingOn(WRITING);
  if (view._tag === "Guessing") return waitingOn(GUESSING);
  const nextRound = primaryControl(
    "next-round",
    NEXT_ROUND,
    hostGameStep(WhoAmIAction.cases.NextRound.make({})),
  );
  const skip = hostGameStep(WhoAmIAction.cases.NextRound.make({ early: true }));
  return { actions: [heldControl(nextRound, view.heldUntil, skip)], picks: [], note: null };
};
