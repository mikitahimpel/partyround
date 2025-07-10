import { err, errAsync, ok, okAsync, ResultAsync } from "neverthrow";
import type { GameStatus, Role, StartedGame } from "@who-am-i/core";
import { DatabaseError, UnknownError } from "../../common/errors";
import {
  IncorrectRoleGuessError,
  CannotUpdateRoleError,
  RoleOutOfTurnError,
  AllRolesAreGuessedError,
} from "./role-errors";
import type { Logger } from "../../infra/logger";
import { buildCreateRole as buildCreateRoleRepo } from "./role-repo";

export const buildCreateRole = buildCreateRoleRepo;

export const buildGetAllByRound =
  ({
    getAllRolesByRound,
  }: {
    getAllRolesByRound: (args: {
      round: number;
    }) => ResultAsync<Role[], DatabaseError | UnknownError>;
  }) =>
  ({ round, userId }: { round: number; userId: string }) => {
    return getAllRolesByRound({ round }).map((roles) =>
      roles.map((role) => {
        if (role.createdTo === userId && !role.isGuessed) {
          return { ...role, name: "Unknown" };
        }

        return role;
      }),
    );
  };

export const buildSetupRoleName =
  ({
    updateRoleName,
    getAllRolesByRound,
    updateGameStatus,
  }: {
    updateRoleName: (args: {
      name: string;
      userId: string;
    }) => ResultAsync<Role, DatabaseError | UnknownError>;
    getAllRolesByRound: (args: {
      round: number;
    }) => ResultAsync<Role[], DatabaseError | UnknownError>;
    updateGameStatus: (args: {
      status: GameStatus;
    }) => ResultAsync<StartedGame, DatabaseError | UnknownError>;
  }) =>
  ({ name, userId }: { name: string; userId: string }) => {
    return updateRoleName({ name, userId })
      .andThen((role) =>
        role === undefined ? errAsync(new CannotUpdateRoleError()) : ok(role),
      )
      .andThen((role) =>
        getAllRolesByRound({ round: role.round }).andThen((roles) => {
          const isAllRolesHaveNames =
            roles.length > 0 && roles.every((r) => r.name);

          if (isAllRolesHaveNames) {
            return updateGameStatus({ status: "playing" }).map((game) => ({
              role,
              game,
            }));
          }

          return okAsync({ role });
        }),
      );
  };

export const buildGetNextUnguessedRolePosition =
  ({
    getUnguessedRolesByRound,
  }: {
    getUnguessedRolesByRound: (args: {
      round: number;
    }) => ResultAsync<Role[], DatabaseError | UnknownError>;
  }) =>
  ({ round, activePosition }: { round: number; activePosition: number }) => {
    return getUnguessedRolesByRound({ round })
      .andThen((unguessedRoles) => {
        if (unguessedRoles.length === 0) {
          return err(new AllRolesAreGuessedError());
        }

        const nextRole = unguessedRoles.find(
          ({ position }) => position > activePosition,
        );

        if (!nextRole) {
          return ok(unguessedRoles[0]);
        }

        return ok(nextRole);
      })
      .map(({ position }) => position);
  };

export const buildUpdateActiveRole =
  ({
    logger,
    getNextUnguessedRolePosition,
    updateGameActiveRole,
    updateGameStatus
  }: {
    logger: Logger;
    getNextUnguessedRolePosition: (args: {
      round: number;
      activePosition: number;
    }) => ResultAsync<
      number,
      DatabaseError | UnknownError | AllRolesAreGuessedError
    >;
    updateGameActiveRole: (args: {
      activeRolePosition: number;
    }) => ResultAsync<StartedGame, DatabaseError | UnknownError>;
    updateGameStatus: (args: {
      status: GameStatus;
    }) => ResultAsync<StartedGame, DatabaseError | UnknownError>;
  }) =>
  ({ round, activePosition }: { round: number; activePosition: number }) => {
    return getNextUnguessedRolePosition({ round, activePosition })
      .andThen((nextPosition) =>
        updateGameActiveRole({
          activeRolePosition: nextPosition,
        }),
      )
      .andTee((game) =>
        logger.info("Game active role position and status updated", {
          game,
        }),
      )
      .orElse((error) =>
        error instanceof AllRolesAreGuessedError
          ? updateGameStatus({
              status: "round-ended",
            })
          : errAsync(error),
      );
  };

export const buildGuessRoleBase =
  ({
    markRoleAsGuessed,
  }: {
    markRoleAsGuessed: (args: {
      userId: string;
      round: number;
    }) => ResultAsync<Role, DatabaseError | UnknownError>;
  }) =>
  ({
    role,
    game,
    userId,
    guess,
  }: {
    role: Role;
    game: StartedGame;
    userId: string;
    guess: string;
  }) => {
    if (role.position !== game.activeRolePosition) {
      return errAsync(new RoleOutOfTurnError());
    }
    const isCorrect =
      role.name?.toLowerCase().trim() === guess.toLowerCase().trim();

    if (!isCorrect) {
      return errAsync(new IncorrectRoleGuessError());
    }

    return markRoleAsGuessed({ userId, round: game.activeRound });
  };

export const buildGuessRole =
  ({
    updateActiveRole,
    getGame,
    guessRoleBase,
    getRoleByUserAndRound,
  }: {
    updateActiveRole: (args: {
      round: number;
      activePosition: number;
    }) => ResultAsync<StartedGame, UnknownError | DatabaseError>;
    getGame: () => ResultAsync<StartedGame, Error>;
    guessRoleBase: (args: {
      role: Role;
      game: StartedGame;
      userId: string;
      guess: string;
    }) => ResultAsync<
      Role,
      | DatabaseError
      | UnknownError
      | RoleOutOfTurnError
      | IncorrectRoleGuessError
    >;
    getRoleByUserAndRound: (args: {
      userId: string;
      round: number;
    }) => ResultAsync<Role, DatabaseError | UnknownError>;
  }) =>
  ({ guess, userId }: { guess: string; userId: string }) => {
    return getGame().andThen((game) =>
      getRoleByUserAndRound({ userId, round: game.activeRound }).map(
        (role) => ({
          roleResult: guessRoleBase({ role, game, userId, guess }),
          gameResult: updateActiveRole({
            round: game.activeRound,
            activePosition: game.activeRolePosition,
          }),
        }),
      ),
    );
  };
