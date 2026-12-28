import type { Component } from "svelte";
import { GameModeId } from "@partyround/schema";

type GameModeConfig = {
  readonly component: () => Promise<{ default: Component<any> }>;
  readonly label: string;
};

const whoAmI: GameModeConfig = {
  component: () => import("./who-am-i/who-am-i-game.svelte"),
  label: "Who Am I",
};

const registry: Record<GameModeId, GameModeConfig> = {
  "who-am-i": whoAmI,
  quiz: {
    component: () => import("./quiz/quiz-game.svelte"),
    label: "Quiz",
  },
  signal: {
    component: () => import("./signal/signal-game.svelte"),
    label: "Signal",
  },
};

export function getGameMode(mode: GameModeId): GameModeConfig {
  return registry[mode];
}

export function getGameModes(): ReadonlyArray<{ id: GameModeId; label: string }> {
  return GameModeId.literals.map((id) => ({ id, label: registry[id].label }));
}
