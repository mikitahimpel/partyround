import type { GameRulebook } from "@partyround/game-sdk";
import { BoardRulebook } from "@partyround/game-board";
import { QuizRulebook } from "@partyround/game-quiz";
import { SignalRulebook } from "@partyround/game-signal";
import { WhoAmIRulebook } from "@partyround/game-who-am-i";
import type { GameModeId } from "@partyround/schema";

export const rulebooks = {
  "who-am-i": WhoAmIRulebook,
  quiz: QuizRulebook,
  signal: SignalRulebook,
  board: BoardRulebook,
} as const satisfies { readonly [Id in GameModeId]: GameRulebook };

export const rulebookFor = (mode: GameModeId): GameRulebook => rulebooks[mode];
