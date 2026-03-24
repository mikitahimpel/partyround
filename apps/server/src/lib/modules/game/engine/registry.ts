import type { GameModeId } from "@party-games/schema";
import { WhoAmIEngineLive } from "./who-am-i";
import { QuizEngineLive } from "./quiz";

type EngineLayer = typeof WhoAmIEngineLive | typeof QuizEngineLive;

const registry: Record<GameModeId, EngineLayer> = {
  "who-am-i": WhoAmIEngineLive,
  "quiz": QuizEngineLive,
};

export function getEngineLayer(mode: GameModeId): EngineLayer {
  return registry[mode] ?? WhoAmIEngineLive;
}
