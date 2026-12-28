import type { WhoAmIView } from "@partyround/game-who-am-i";
import { defineDisplayGameModel } from "@partyround/display-model";

import { whoAmIBoard } from "./board.ts";
import { whoAmIDemo } from "./demo.ts";
import { whoAmIEyebrow } from "./stage-model.ts";

export const whoAmIDisplay = defineDisplayGameModel<WhoAmIView>({
  eyebrow: whoAmIEyebrow,
  title: "Who Am I",
  board: whoAmIBoard,
  demo: whoAmIDemo,
});
