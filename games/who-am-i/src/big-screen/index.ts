import { defineBigScreen } from "@partyround/game-sdk/screen";
import type { WhoAmIView } from "../view";
import { whoAmIDemo } from "./demo";
import { whoAmIEyebrow, whoAmIScreen } from "./screen";
import { whoAmIStandings } from "./standings";

export const whoAmIBigScreen = defineBigScreen<WhoAmIView>({
  title: "Who Am I",
  eyebrow: whoAmIEyebrow,
  screen: whoAmIScreen,
  standings: whoAmIStandings,
  picturesAhead: () => [],
  demo: whoAmIDemo,
});
