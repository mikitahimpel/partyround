import type { GameModeId } from "@partyround/schema";
import { boardName } from "$lib/modules/game/board/name";
import * as m from "$lib/paraglide/messages";

export interface GameArt {
  readonly image: string;
  readonly label: () => string;
}

export const GAME_ART: Record<GameModeId, GameArt> = {
  "who-am-i": {
    image: "/images/props/who-am-i-stage-cutout.png",
    label: m.room_layout_mode_whoami,
  },
  quiz: { image: "/images/props/quiz-podium-stage-cutout.png", label: m.room_layout_mode_quiz },
  signal: { image: "/images/props/signal-board.svg", label: m.room_layout_mode_signal },
  board: { image: "/images/props/board-grid.svg", label: boardName },
};

export const gameLabel = (gameId: GameModeId) => GAME_ART[gameId].label();
