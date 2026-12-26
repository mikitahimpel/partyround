import type { GameGuide } from "@partyround/game-core";
import { QuizGuide } from "@partyround/game-quiz";
import { SignalGuide } from "@partyround/game-signal";
import { WhoAmIGuide } from "@partyround/game-who-am-i";
import type { GameModeId } from "@partyround/schema";

export const guides = {
  "who-am-i": WhoAmIGuide,
  quiz: QuizGuide,
  signal: SignalGuide,
} as const satisfies { readonly [Id in GameModeId]: GameGuide };

export const guideFor = (mode: GameModeId): GameGuide => guides[mode];
