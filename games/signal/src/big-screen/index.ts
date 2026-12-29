import { defineBigScreen } from "@partyround/game-sdk/screen";
import { signalHostControls } from "../host-controls";
import type { SignalView } from "../view/view-schema";
import { signalDemo } from "./demo";
import { signalEyebrow, signalScreen } from "./screen";
import { signalStandings } from "./standings";

export const signalBigScreen = defineBigScreen<SignalView>({
  title: { en: "Signal", ru: "Сигнал" },
  eyebrow: signalEyebrow,
  screen: signalScreen,
  standings: signalStandings,
  picturesAhead: () => [],
  demo: signalDemo,
  host: signalHostControls,
});
