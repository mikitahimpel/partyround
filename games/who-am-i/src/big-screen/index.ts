import { defineBigScreen } from "@partyround/game-sdk/screen";
import { whoAmIHostControls } from "../host-controls";
import type { WhoAmIView } from "../view";
import { whoAmIDemo } from "./demo";
import { whoAmIEyebrow, whoAmIScreen } from "./screen";
import { whoAmIStandings } from "./standings";

export const whoAmIBigScreen = defineBigScreen<WhoAmIView>({
  title: { en: "Who Am I", ru: "Кто\u00a0я" },
  eyebrow: whoAmIEyebrow,
  screen: whoAmIScreen,
  standings: whoAmIStandings,
  picturesAhead: () => [],
  demo: whoAmIDemo,
  host: whoAmIHostControls,
});
