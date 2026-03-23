import { Context, Data, Effect } from "effect";
import type { Game } from "./game-state";
import type { Player } from "./player";

export type GameStateChange = {
  readonly game: Game;
  readonly events: ReadonlyArray<{
    entity: string;
    action: "insert" | "update" | "delete";
    data: unknown;
  }>;
};

export type GameAction = {
  readonly action: string;
  readonly payload: unknown;
  readonly userId: string;
};

export class GameError extends Data.TaggedError("GameError")<{
  readonly message: string;
  readonly code: string;
}> {}

export const stateChange = (
  game: Game,
  events: GameStateChange["events"] = [],
): GameStateChange => ({ game, events });

export class GameEngine extends Context.Tag("GameEngine")<
  GameEngine,
  {
    readonly setup: (players: ReadonlyArray<Player>) => Effect.Effect<GameStateChange, GameError>;
    readonly handleAction: (action: GameAction) => Effect.Effect<GameStateChange, GameError>;
    readonly getState: () => Effect.Effect<Game, GameError>;
  }
>() {}
