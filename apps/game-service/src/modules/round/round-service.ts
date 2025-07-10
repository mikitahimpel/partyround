import { Game, GameStatus, Player, Role, StartedGame } from "@who-am-i/core";
import { ResultAsync } from "neverthrow";
import { Logger } from "../../infra/logger";
import { generateRandomPairs } from "./random-id-pairs-service";
import { DatabaseError, UnknownError } from "../../common/errors";
import { generateRandomArray } from "../../common/array-utils";

type StartRoundWithPlayersDeps = {
  logger: Logger;
  getGame: () => ResultAsync<Game, Error>;
  updateActiveRoundAndStatus: (args: {
    activeRound: number;
    status: GameStatus;
  }) => ResultAsync<StartedGame, UnknownError | DatabaseError>;
  createRole: (args: {
    createdBy: string;
    createdTo: string;
    round: number;
    position: number;
  }) => ResultAsync<Role, Error>;
};

export const buildStartRoundWithPlayers =
  ({
    logger,
    getGame,
    updateActiveRoundAndStatus,
    createRole,
  }: StartRoundWithPlayersDeps) =>
  ({ players }: { players: Player[] }) => {
    logger.info("Starting round with provided players");

    return getGame()
      .andThen((game) => {
        const activeRound =
          game.activeRound === null ? 1 : game.activeRound + 1;

        return updateActiveRoundAndStatus({
          activeRound,
          status: "planning",
        });
      })
      .andThen((game) =>
        generateRandomPairs(players.map((player) => player.userId)).map(
          (pairs) => ({ game, pairs }),
        ),
      )
      .andThen(({ game, pairs }) => {
        const positions = generateRandomArray(pairs.length);

        return ResultAsync.combine(
          pairs.map((pair, index) =>
            createRole({
              createdBy: pair.from,
              createdTo: pair.to,
              round: game.activeRound,
              position: positions[index],
            }),
          ),
        ).map((roles) => ({ game, roles }));
      });
  };

type StartRoundDeps = {
  logger: Logger;
  getAllPlayers: () => ResultAsync<Player[], Error>;
  startRoundWithPlayers: (args: { players: Player[] }) => ResultAsync<
    {
      game: StartedGame;
      roles: Role[];
    },
    Error
  >;
};

export const buildStartRound =
  ({ logger, getAllPlayers, startRoundWithPlayers }: StartRoundDeps) =>
  () => {
    logger.info("Starting round with fetching all players");

    return getAllPlayers().andThen((players) =>
      startRoundWithPlayers({ players }),
    );
  };
