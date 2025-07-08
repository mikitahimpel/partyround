import { err, errAsync, ok, okAsync, ResultAsync } from "neverthrow";
import { Database, schema } from "../../infra/db";
import {
  createDatabaseError,
  DatabaseError,
  UnknownError,
} from "../../common/errors";
import { and, eq, isNull } from "drizzle-orm";
import {
  IncorrectRoleGuessError,
  CannotUpdateRoleError,
  RoleOutOfTurnError,
  AllRolesAreGuessedError,
} from "./role-errors";
import { Role, StartedGame } from "@who-am-i/core";
import { Logger } from "../../infra/logger";

export const buildCreateRole =
  ({ db }: { db: Database }) =>
  ({
    round,
    createdBy,
    createdTo,
    position,
  }: {
    round: number;
    createdBy: string;
    createdTo: string;
    position: number;
  }) =>
    ResultAsync.fromPromise(
      db
        .insert(schema.role)
        .values({
          createdBy,
          createdTo,
          round,
          position,
        })
        .returning()
        .then(([role]) => role),
      createDatabaseError,
    );

export const buildGetAllByRound =
  ({ db }: { db: Database }) =>
  ({ round, userId }: { round: number; userId: string }) =>
    ResultAsync.fromPromise(
      db.select().from(schema.role).where(eq(schema.role.round, round)),
      createDatabaseError,
    ).map((roles) =>
      roles.map((role) =>
        role.createdTo === userId ? { ...role, name: "Unknown" } : role,
      ),
    );

export const buildSetupRoleName =
  ({ db }: { db: Database }) =>
  ({ name, userId }: { name: string; userId: string }) =>
    ResultAsync.fromPromise(
      db
        .update(schema.role)
        .set({ name })
        .where(and(eq(schema.role.createdBy, userId), isNull(schema.role.name)))
        .returning()
        .then(([role]) => role),
      createDatabaseError,
    )
      .andThen((role) =>
        role === undefined ? errAsync(new CannotUpdateRoleError()) : ok(role),
      )
      .andThen((role) =>
        ResultAsync.fromPromise(
          db
            .select()
            .from(schema.role)
            .where(eq(schema.role.round, role.round)),
          createDatabaseError,
        ).andThen((roles) => {
          const isAllRolesHaveNames =
            roles.length > 0 && roles.every((r) => r.name);

          if (isAllRolesHaveNames) {
            return ResultAsync.fromPromise(
              db
                .update(schema.game)
                .set({ status: "playing" })
                .returning()
                .then(([game]) => game),
              createDatabaseError,
            ).map((game) => ({ role, game }));
          }

          return okAsync({ role });
        }),
      );

export const buildGetNextUnguessedRolePosition =
  ({ db }: { db: Database }) =>
  ({ round, activePosition }: { round: number; activePosition: number }) =>
    ResultAsync.fromPromise(
      db
        .select()
        .from(schema.role)
        .where(
          and(eq(schema.role.round, round), eq(schema.role.isGuessed, false)),
        )
        .orderBy(schema.role.position),
      createDatabaseError,
    )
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

export const buildUpdateActiveRole =
  ({
    db,
    logger,
    getNextUnguessedRolePosition,
  }: {
    db: Database;
    logger: Logger;
    getNextUnguessedRolePosition: (args: {
      round: number;
      activePosition: number;
    }) => ResultAsync<number, Error>;
  }) =>
  ({ round, activePosition }: { round: number; activePosition: number }) =>
    getNextUnguessedRolePosition({ round, activePosition })
      .andThen((nextPosition) =>
        ResultAsync.fromPromise(
          db
            .update(schema.game)
            .set({
              activeRolePosition: nextPosition ?? 0,
              status: nextPosition !== null ? "playing" : "finished",
            })
            .returning()
            .then(([updatedGame]) => updatedGame as StartedGame),
          createDatabaseError,
        ),
      )
      .andTee((game) =>
        logger.info("Game active role position and status updated", {
          game,
        }),
      );

export const buildGuessRoleBase =
  ({ db }: { db: Database }) =>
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

    return ResultAsync.fromPromise(
      db
        .update(schema.role)
        .set({ isGuessed: true })
        .where(
          and(
            eq(schema.role.createdTo, userId),
            eq(schema.role.round, game.activeRound),
          ),
        )
        .returning()
        .then(([role]) => role),
      createDatabaseError,
    );
  };

export const buildGuessRole =
  ({
    db,
    updateActiveRole,
    getGame,
    guessRoleBase,
  }: {
    db: Database;
    logger: Logger;
    updateActiveRole: (args: {
      round: number;
      activePosition: number;
    }) => ResultAsync<StartedGame, Error>;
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
  }) =>
  ({ guess, userId }: { guess: string; userId: string }) =>
    getGame().andThen((game) =>
      ResultAsync.fromPromise(
        db
          .select()
          .from(schema.role)
          .where(
            and(
              eq(schema.role.createdTo, userId),
              eq(schema.role.round, game.activeRound),
            ),
          )
          .then(([role]) => role),
        createDatabaseError,
      ).map((role) => ({
        roleResult: guessRoleBase({ role, game, userId, guess }),
        gameResult: updateActiveRole({
          round: game.activeRound,
          activePosition: game.activeRolePosition,
        }),
      })),
    );
