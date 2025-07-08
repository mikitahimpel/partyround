import { eq } from "drizzle-orm";
import { ok, err, ResultAsync } from "neverthrow";
import type { Logger } from "../../infra/logger";
import { type Database, schema } from "../../infra/db";
import type { Game, Player, Role, StartedGame } from "@who-am-i/core";
import {
  createDatabaseError,
  DatabaseError,
  UnknownError,
} from "../../common/errors";
import {
  PlayerNotAdminError,
  NotEnoughPlayersError,
  PlayersNotReadyError,
  GameNotFoundError,
  PlayerNotFoundError,
  GameNotStartedError,
} from "./game-errors";

export const buildCreateGame =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  () => {
    logger.info("Start to create game");
    return ResultAsync.fromPromise(
      db
        .insert(schema.game)
        .values({})
        .returning()
        .then(([game]) => game),
      createDatabaseError,
    )
      .andTee(() => logger.info("Game created"))
      .orTee((error) =>
        logger.error("Failed to create game", { error: error.message }),
      );
  };

export const buildStartGame =
  ({
    db,
    logger,
    getAllPlayers,
    startRound,
  }: {
    db: Database;
    logger: Logger;
    getAllPlayers: () => ResultAsync<Player[], UnknownError | DatabaseError>;
    startRound: (args: {
      players: Player[];
    }) => ResultAsync<
      { game: StartedGame; roles: Role[] },
      UnknownError | DatabaseError
    >;
  }) =>
  ({ userId }: { userId: string }) => {
    logger.info("Start to start game");
    return ResultAsync.fromPromise(
      db
        .select()
        .from(schema.player)
        .where(eq(schema.player.userId, userId))
        .then(([player]) => player),
      createDatabaseError,
    )
      .andThen((player) => {
        if (!player) {
          return err(new PlayerNotFoundError());
        }

        if (!player.isAdmin) {
          return err(new PlayerNotAdminError());
        }

        return ok(player);
      })
      .andThen(() => getAllPlayers())
      .andThen((players) => {
        if (players.length < 2) {
          return err(new NotEnoughPlayersError());
        }

        if (players.some((player) => player.status !== "ready")) {
          return err(new PlayersNotReadyError());
        }

        return ok(players);
      })
      .andThen((players) => {
        const updateGameStatusResult = ResultAsync.fromPromise(
          db
            .update(schema.game)
            .set({ status: "planning" })
            .returning()
            .then(([game]) => game),
          createDatabaseError,
        );
        return ResultAsync.combine([
          updateGameStatusResult,
          startRound({ players }),
        ]);
      })
      .map(([_, updatedGameAndCreatedRoles]) => updatedGameAndCreatedRoles)
      .andTee(({ game }) => logger.info("Game started", { game }));
  };

export const buildGetGame =
  ({ db, logger }: { db: Database; logger: Logger }) =>
  () =>
    ResultAsync.fromPromise(db.query.game.findFirst(), createDatabaseError)
      .andThen((game) => {
        if (!game) {
          return err(new GameNotFoundError());
        }

        return ok(game);
      })
      .orTee((error) => {
        logger.error("Failed to get game", { error });
      });

export const buildGetStartedGame =
  ({ getGame }: { getGame: () => ResultAsync<Game, Error> }) =>
  () =>
    getGame().andThen((game) => {
      if (game.status === "waiting") {
        return err(new GameNotStartedError());
      }

      return ok(game as StartedGame);
    });

export const buildUpdateActiveGameRound =
  ({ db }: { db: Database }) =>
  (activeRound: number) =>
    ResultAsync.fromPromise(
      db
        .update(schema.game)
        .set({ activeRound, activeRolePosition: 0 })
        .returning()
        .then(([game]) => game as StartedGame),
      createDatabaseError,
    );
