import { defineBigScreen } from "@partyround/game-sdk/screen";
import type { SignalView } from "../view/view-schema";
import { signalDemo } from "./demo";
import { signalEyebrow, signalScreen } from "./screen";
import { signalStandings } from "./standings";

export const signalBigScreen = defineBigScreen<SignalView>({
  title: "Signal",
  eyebrow: signalEyebrow,
  screen: signalScreen,
  standings: signalStandings,
  picturesAhead: () => [],
  demo: signalDemo,
});
