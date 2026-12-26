import { Schema } from "effect";
import { QuizView } from "@partyround/game-quiz";
import { WhoAmIView } from "@partyround/game-who-am-i";

/** A game's public view (`GameDefinition.projectDisplay`), tagged with the game it belongs to. */
export const GameView = Schema.TaggedUnion({
  Quiz: { view: QuizView },
  WhoAmI: { view: WhoAmIView },
});

export type GameView = typeof GameView.Type;
