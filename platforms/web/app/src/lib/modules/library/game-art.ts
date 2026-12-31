import type { GameModeId } from "@partyround/schema";
import type { PropName } from "$lib/components/prop";
import { gameName } from "$lib/modules/game-catalog";

export interface GameArt {
  readonly prop: PropName;
}

export const GAME_ART: Record<GameModeId, GameArt> = {
  "who-am-i": { prop: "who-am-i-stage-cutout" },
  quiz: { prop: "quiz-podium-stage-cutout" },
  board: { prop: "board-stage" },
};

export const gameLabel = (gameId: GameModeId) => gameName(gameId);
