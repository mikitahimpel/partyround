import type { Component } from "svelte";
import type { GameModeId } from "@party-games/schema";

type GameModeConfig = {
  readonly component: () => Promise<{ default: Component<any> }>;
  readonly label: string;
};

const registry: Record<GameModeId, GameModeConfig> = {
  "who-am-i": {
    component: () => import("./who-am-i/who-am-i-game.svelte"),
    label: "Who Am I",
  },
  quiz: {
    component: () => import("./quiz/quiz-game.svelte"),
    label: "Quiz",
  },
};

export function getGameMode(mode: GameModeId): GameModeConfig {
  return registry[mode] ?? registry["who-am-i"];
}

export function getGameModes(): ReadonlyArray<{ id: GameModeId; label: string }> {
  return Object.entries(registry).map(([id, config]) => ({
    id: id as GameModeId,
    label: config.label,
  }));
}
