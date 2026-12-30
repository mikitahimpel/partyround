import type { GameDefinition } from "@partyround/game-sdk";
import type { BigScreen, TaggedView } from "@partyround/game-sdk/screen";
import { boardBigScreen } from "@partyround/game-board";
import { quizBigScreen } from "@partyround/game-quiz";
import { signalBigScreen } from "@partyround/game-signal";
import { whoAmIBigScreen } from "@partyround/game-who-am-i";
import type { GameModeId } from "@partyround/schema";
import { games } from "./games";

// `any` is the existential, as in `AnyGameDefinition`: only the display view is read here.
type ShownBy<View> = GameDefinition<string, any, any, any, any, any, View>;

/** What a big screen needs of one game: its id, its rules and its screens, for one view type. */
export type ReadBigScreen<R> = <View extends TaggedView>(
  mode: GameModeId,
  game: ShownBy<View>,
  bigScreen: BigScreen<View>,
) => R;

/**
 * A game paired with its big screen. The pair keeps its view type to itself: a caller reads it
 * through `use`, which is generic over the view, so a table of games of different view types
 * needs no cast and no case per game.
 */
export interface BigScreenEntry {
  readonly use: <R>(read: ReadBigScreen<R>) => R;
}

const entry = <View extends TaggedView>(
  mode: GameModeId,
  game: ShownBy<View>,
  bigScreen: BigScreen<View>,
): BigScreenEntry => ({ use: (read) => read(mode, game, bigScreen) });

/**
 * Every game's big screen; registering a game adds one line here and one in `games`. The
 * order is the order the display demo plays them in.
 */
export const bigScreens: { readonly [Id in GameModeId]: BigScreenEntry } = {
  quiz: entry("quiz", games.quiz, quizBigScreen),
  "who-am-i": entry("who-am-i", games["who-am-i"], whoAmIBigScreen),
  signal: entry("signal", games.signal, signalBigScreen),
  board: entry("board", games.board, boardBigScreen),
};
