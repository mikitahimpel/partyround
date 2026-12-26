import type { WhoAmIView } from "@partyround/game-who-am-i";
import { defineTvGameModel } from "@partyround/tv-ui/model";

import { whoAmIBoard } from "./board.ts";
import { whoAmIDemo } from "./demo.ts";
import { whoAmIEyebrow } from "./stage-model.ts";

export const whoAmITvModel = defineTvGameModel<WhoAmIView>({
  eyebrow: whoAmIEyebrow,
  title: "Who Am I",
  board: whoAmIBoard,
  demo: whoAmIDemo,
});

export { whoAmIBoard };
