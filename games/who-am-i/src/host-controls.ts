import { hostGameStep, type HostControls, primaryControl, waitingOn } from "@partyround/game-sdk";
import type { WhoAmIAction } from "./schema";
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

/** Players write and guess on their phones; the host starts the next round. */
export const whoAmIHostControls = (view: Pick<WhoAmIView, "_tag">): HostControls<WhoAmIAction> => {
  if (view._tag === "Writing") return waitingOn(WRITING);
  if (view._tag === "Guessing") return waitingOn(GUESSING);
  const nextRound = primaryControl(
    "next-round",
    NEXT_ROUND,
    hostGameStep<WhoAmIAction>({ _tag: "NextRound" }),
  );
  return { actions: [nextRound], picks: [], note: null };
};
