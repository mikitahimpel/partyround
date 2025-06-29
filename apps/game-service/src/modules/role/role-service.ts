import { errAsync, ok, okAsync, ResultAsync } from "neverthrow";
import { Database, schema } from "../../infra/db";
import { createDatabaseError } from "../../common/errors";
import { and, eq, isNull } from "drizzle-orm";
import { RoleNotFoundError, RoleOutOfTurnError } from "./role-errors";
import { StartedGame } from "@who-am-i/core";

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
        role === undefined ? errAsync(new RoleNotFoundError()) : ok(role),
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
  ({ round }: { round: number }) =>
    ResultAsync.fromPromise(
      db
        .select()
        .from(schema.role)
        .where(
          and(eq(schema.role.round, round), eq(schema.role.isGuessed, false)),
        )
        .orderBy(schema.role.position),
      createDatabaseError,
    ).map((roles) => roles[0]?.position ?? null);

export const buildGuessRole =
  ({
    db,
    getNextUnguessedRolePosition,
    getGame,
  }: {
    db: Database;
    getNextUnguessedRolePosition: (args: {
      round: number;
    }) => ResultAsync<number | null, Error>;
    getGame: () => ResultAsync<StartedGame, Error>;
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
      )
        .andThen((role) => {
          if (!role) {
            return errAsync(new RoleNotFoundError());
          }
          if (role.position !== game.activeRolePosition) {
            return errAsync(new RoleOutOfTurnError());
          }
          const isCorrect =
            role.name?.toLowerCase().trim() === guess.toLowerCase().trim();
          if (isCorrect) {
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
                .then(([role]) => ({ role, isCorrect })),
              createDatabaseError,
            );
          }
          return okAsync({ isCorrect });
        })
        .andThen((result) =>
          getNextUnguessedRolePosition({ round: game.activeRound }).andThen(
            (nextPosition) => {
              return ResultAsync.fromPromise(
                db
                  .update(schema.game)
                  .set({
                    activeRolePosition: nextPosition ?? 0,
                    status: nextPosition !== null ? "playing" : "finished",
                  })
                  .returning()
                  .then(([updatedGame]) => updatedGame),
                createDatabaseError,
              ).map((game) =>
                result.isCorrect ? { game, role: result.role } : { game },
              );
            },
          ),
        ),
    );
