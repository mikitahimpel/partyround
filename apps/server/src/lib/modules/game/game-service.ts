import { Context, Effect, Layer } from "effect";
import type { Game, GameStatus, StartedGame } from "@party-games/schema";
import { DatabaseError } from "../../core";
import { GameNotFoundError, GameNotStartedError } from "./game-errors";
import { GameRepository } from "./game-repository";

export class GameService extends Context.Tag("GameService")<
  GameService,
  {
    readonly create: () => Effect.Effect<Game, DatabaseError>;
    readonly get: () => Effect.Effect<Game, GameNotFoundError | DatabaseError>;
    readonly getStarted: () => Effect.Effect<
      StartedGame,
      GameNotFoundError | GameNotStartedError | DatabaseError
    >;
    readonly updateStatus: (status: GameStatus) => Effect.Effect<Game, DatabaseError>;
    readonly updateActiveRound: (args: {
      activeRound: number;
      status: GameStatus;
    }) => Effect.Effect<StartedGame, DatabaseError>;
    readonly updateActiveRolePosition: (
      position: number,
    ) => Effect.Effect<StartedGame, DatabaseError>;
  }
>() {}

const toStartedGame = (g: Game): StartedGame => ({
  status: g.status as StartedGame["status"],
  activeRound: g.activeRound!,
  activeRolePosition: g.activeRolePosition!,
});

export const GameServiceLive = Layer.effect(
  GameService,
  Effect.gen(function* () {
    const repository = yield* GameRepository;

    return {
      create: () => repository.insert(),

      get: () =>
        Effect.flatMap(
          repository.findFirst(),
          (g): Effect.Effect<Game, GameNotFoundError> =>
            g === undefined ? Effect.fail(new GameNotFoundError()) : Effect.succeed(g),
        ),

      getStarted: () =>
        Effect.flatMap(
          repository.findFirst(),
          (g): Effect.Effect<StartedGame, GameNotFoundError | GameNotStartedError> => {
            if (g === undefined) return Effect.fail(new GameNotFoundError());
            if (g.status === "waiting") return Effect.fail(new GameNotStartedError());
            return Effect.succeed(toStartedGame(g));
          },
        ),

      updateStatus: (status) => repository.updateStatus(status),

      updateActiveRound: (args) =>
        Effect.map(repository.updateActiveRound(args), toStartedGame),

      updateActiveRolePosition: (position) =>
        Effect.map(repository.updateActiveRolePosition(position), toStartedGame),
    };
  }),
);
