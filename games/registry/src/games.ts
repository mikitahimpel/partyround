import type { AnyGameDefinition, GameDefinition } from "@partyround/game-sdk";
import { Board } from "@partyround/game-board";
import { Quiz } from "@partyround/game-quiz";
import { Signal } from "@partyround/game-signal";
import { WhoAmI } from "@partyround/game-who-am-i";
import type { GameModeId } from "@partyround/schema";

type GameById<Id extends string> = GameDefinition<Id, any, any, any, any, any, any>;

export const games = {
  "who-am-i": WhoAmI,
  quiz: Quiz,
  signal: Signal,
  board: Board,
} as const satisfies { readonly [Id in GameModeId]: GameById<Id> };

export type Games = typeof games;

export const gameFor = (mode: GameModeId): AnyGameDefinition => games[mode];
