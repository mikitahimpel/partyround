import { Data } from "effect";
import type { BoardRow } from "@partyround/display-model";

import { boardOf } from "../games.ts";
import type { GameStage, RoomStage } from "../tv-screen.ts";

type Finished = Extract<RoomStage, { readonly _tag: "Finished" }>;

/** How a finished game ends on screen. */
export type FinishedScene = Data.TaggedEnum<{
  Podium: { readonly rows: ReadonlyArray<BoardRow> };
  LastView: { readonly game: GameStage };
}>;
export const FinishedScene = Data.taggedEnum<FinishedScene>();

// A game with points ends on a podium; one without (Who Am I) ends on its own last view. While
// the host steps through the game's questions, the stage shows the one they are on.
export const finishedSceneOf = ({ game, seats, reviewing }: Finished): FinishedScene => {
  if (reviewing === true) return FinishedScene.LastView({ game });
  const board = boardOf(game, seats);
  if (board._tag === "Scores") {
    return FinishedScene.Podium({ rows: board.rows });
  }
  return FinishedScene.LastView({ game });
};
