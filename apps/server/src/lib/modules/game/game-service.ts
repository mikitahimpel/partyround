import { Context, Effect, Layer } from "effect";
import type { Game, GameStatus, StartedGame } from "@party-games/schema";
import type { game } from "@party-games/db/schema/game";
import { DatabaseError } from "../../core";
import { GameNotFoundError, GameNotStartedError } from "./game-errors";
import { GameRepository } from "./game-repository";

type GameRow = typeof game.$inferSelect;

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

const mapRow = (row: GameRow): Game => ({
  status: row.status as GameStatus,
  activeRound: row.activeRound ?? null,
  activeRolePosition: row.activeRolePosition ?? null,
});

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
      create: () => Effect.map(repository.insert(), mapRow),

      get: () =>
        Effect.flatMap(
          repository.findFirst(),
          (row): Effect.Effect<Game, GameNotFoundError> =>
            row === undefined ? Effect.fail(new GameNotFoundError()) : Effect.succeed(mapRow(row)),
        ),

      getStarted: () =>
        Effect.flatMap(
          repository.findFirst(),
          (row): Effect.Effect<StartedGame, GameNotFoundError | GameNotStartedError> => {
            if (row === undefined) return Effect.fail(new GameNotFoundError());
            const g = mapRow(row);
            if (g.status === "waiting") return Effect.fail(new GameNotStartedError());
            return Effect.succeed(toStartedGame(g));
          },
        ),

      updateStatus: (status) => Effect.map(repository.updateStatus(status), mapRow),

      updateActiveRound: (args) =>
        Effect.map(repository.updateActiveRound(args), (row) => toStartedGame(mapRow(row))),

      updateActiveRolePosition: (position) =>
        Effect.map(repository.updateActiveRolePosition(position), (row) =>
          toStartedGame(mapRow(row)),
        ),
    };
  }),
);
