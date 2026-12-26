import type { Component } from "svelte";
import type { GameModeId } from "@partyround/schema";

type GameModeConfig = {
  readonly component: () => Promise<{ default: Component<any> }>;
  readonly label: string;
};

const whoAmI: GameModeConfig = {
  component: () => import("./who-am-i/who-am-i-game.svelte"),
  label: "Who Am I",
};

// Signal has no web UI yet, so it is left out until its screens land.
const registry: Partial<Record<GameModeId, GameModeConfig>> = {
  "who-am-i": whoAmI,
  quiz: {
    component: () => import("./quiz/quiz-game.svelte"),
    label: "Quiz",
  },
};

export function getGameMode(mode: GameModeId): GameModeConfig {
  return registry[mode] ?? whoAmI;
}

export function getGameModes(): ReadonlyArray<{ id: GameModeId; label: string }> {
  return Object.entries(registry).flatMap(([id, config]) =>
    config === undefined ? [] : [{ id: id as GameModeId, label: config.label }],
  );
}
