import { Context, Effect } from "effect"
import type { GameModeId, Game, Player } from "@party-games/schema"

export interface GameStateChange {
  readonly game: Game
  readonly events: ReadonlyArray<{
    entity: string
    action: "insert" | "update" | "delete"
    data: unknown
  }>
}

export interface GameAction {
  readonly action: string
  readonly payload: unknown
  readonly userId: string
}

export class GameError {
  readonly _tag = "GameError"
  constructor(
    readonly message: string,
    readonly code: string,
  ) {}
}

export class GameEngine extends Context.Tag("GameEngine")<
  GameEngine,
  {
    readonly setup: (players: ReadonlyArray<Player>) => Effect.Effect<GameStateChange, GameError>
    readonly handleAction: (action: GameAction) => Effect.Effect<GameStateChange, GameError>
    readonly getState: () => Effect.Effect<Game, GameError>
  }
>() {}
