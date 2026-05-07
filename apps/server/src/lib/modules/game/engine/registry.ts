import { Layer } from "effect";
import type { GameModeId } from "@partyround/schema";
import type { GameEngine } from "@partyround/schema";
import type { GameService } from "../game-service";
import type { PlayerService } from "../player-service";
import type { QuizRepository } from "../quiz-repository";
import type { RoleRepository } from "../role-repository";
import type { WsBroadcast } from "../ws-broadcast";
import { WhoAmIEngineLive } from "./who-am-i";
import { QuizEngineLive } from "./quiz";

type EngineLayer = Layer.Layer<
  GameEngine,
  never,
  GameService | PlayerService | QuizRepository | RoleRepository | WsBroadcast
>;

const registry: Record<GameModeId, EngineLayer> = {
  "who-am-i": WhoAmIEngineLive,
  quiz: QuizEngineLive,
};

export function getEngineLayer(mode: GameModeId): EngineLayer {
  return registry[mode] ?? WhoAmIEngineLive;
}
