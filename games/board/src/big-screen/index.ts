import { defineBigScreen } from "@partyround/game-sdk/screen";
import { boardHostControls } from "../host-controls";
import { BOARD_NAME } from "../name";
import type { BoardView } from "../view/view-schema";
import { boardDemo } from "./demo";
import {
  boardEyebrow,
  boardReviewCount,
  boardReviewEyebrow,
  boardReviewScreen,
  boardScreen,
} from "./screen";
import { boardStandings } from "./standings";

// Setup and the end name their set; every other moment carries its language.
const languageOf = (view: BoardView) =>
  view._tag === "Setup" || view._tag === "GameOver" ? view.set.locale : view.language;

const picturesAhead = (view: BoardView) => {
  if ("prompt" in view && view.prompt.image !== undefined) return [view.prompt.image];
  return [];
};

export const boardBigScreen = defineBigScreen<BoardView>({
  title: BOARD_NAME,
  eyebrow: boardEyebrow,
  screen: boardScreen,
  standings: boardStandings,
  picturesAhead,
  demo: boardDemo,
  host: boardHostControls,
  language: languageOf,
  review: { count: boardReviewCount, eyebrow: boardReviewEyebrow, screen: boardReviewScreen },
});
