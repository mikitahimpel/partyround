import type { WhoAmIView } from "@partyround/game-who-am-i";
import { defineTvGameModel } from "@partyround/tv-ui/model";

import { whoAmIBoard } from "./board.ts";
import { whoAmIDemo } from "./demo.ts";

export const whoAmITvModel = defineTvGameModel<WhoAmIView>({
  title: "Who Am I",
  board: whoAmIBoard,
  demo: whoAmIDemo,
});

export { whoAmIBoard };
