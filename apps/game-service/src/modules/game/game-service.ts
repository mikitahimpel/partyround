import { ok, err, ResultAsync } from "neverthrow";
import type { Game, GameStatus, Player, Role, StartedGame } from "@who-am-i/core";
import type { Logger } from "../../infra/logger";
import {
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
  ({ createGame, logger }: { createGame: () => ResultAsync<Game, DatabaseError | UnknownError>; logger: Logger }) =>
  () => {
    logger.info("Start to create game");
    return createGame()
      .andTee(() => logger.info("Game created"))
      .orTee((error) =>
        logger.error("Failed to create game", { error: error.message }),
      );
  };

export const buildStartGame =
  ({
    getPlayerByUserId,
    updateGameStatus,
    logger,
    getAllPlayers,
    startRound,
  }: {
    getPlayerByUserId: (args: { userId: string }) => ResultAsync<Player | undefined, DatabaseError | UnknownError>;
    updateGameStatus: (args: { status: GameStatus }) => ResultAsync<Game, DatabaseError | UnknownError>;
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
    return getPlayerByUserId({ userId })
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
        const updateGameStatusResult = updateGameStatus({ status: "planning" });
        return ResultAsync.combine([
          updateGameStatusResult,
          startRound({ players }),
        ]);
      })
      .map(([_, updatedGameAndCreatedRoles]) => updatedGameAndCreatedRoles)
      .andTee(({ game }) => logger.info("Game started", { game }));
  };

export const buildGetGame =
  ({ getGame, logger }: { getGame: () => ResultAsync<Game | undefined, DatabaseError | UnknownError>; logger: Logger }) =>
  () =>
    getGame()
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
