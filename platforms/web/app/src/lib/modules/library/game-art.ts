import type { GameModeId } from "@partyround/schema";
import { gameName } from "$lib/modules/game-catalog";

export interface GameArt {
  readonly image: string;
}

export const GAME_ART: Record<GameModeId, GameArt> = {
  "who-am-i": { image: "/images/props/who-am-i-stage-cutout.png" },
  quiz: { image: "/images/props/quiz-podium-stage-cutout.png" },
  board: { image: "/images/props/board-grid.svg" },
};

export const gameLabel = (gameId: GameModeId) => gameName(gameId);
