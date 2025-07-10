import { ResultAsync } from "neverthrow";
import { and, eq, isNull } from "drizzle-orm";
import { type Database, schema } from "../../infra/db";
import { createDatabaseError } from "../../common/errors";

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

export const buildGetAllRolesByRound =
  ({ db }: { db: Database }) =>
  ({ round }: { round: number }) =>
    ResultAsync.fromPromise(
      db.select().from(schema.role).where(eq(schema.role.round, round)),
      createDatabaseError,
    );

export const buildUpdateRoleName =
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
    );

export const buildGetRolesByRound =
  ({ db }: { db: Database }) =>
  ({ round }: { round: number }) =>
    ResultAsync.fromPromise(
      db.select().from(schema.role).where(eq(schema.role.round, round)),
      createDatabaseError,
    );


export const buildGetUnguessedRolesByRound =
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
    );


export const buildMarkRoleAsGuessed =
  ({ db }: { db: Database }) =>
  ({ userId, round }: { userId: string; round: number }) =>
    ResultAsync.fromPromise(
      db
        .update(schema.role)
        .set({ isGuessed: true })
        .where(
          and(eq(schema.role.createdTo, userId), eq(schema.role.round, round)),
        )
        .returning()
        .then(([role]) => role),
      createDatabaseError,
    );

export const buildGetRoleByUserAndRound =
  ({ db }: { db: Database }) =>
  ({ userId, round }: { userId: string; round: number }) =>
    ResultAsync.fromPromise(
      db
        .select()
        .from(schema.role)
        .where(
          and(eq(schema.role.createdTo, userId), eq(schema.role.round, round)),
        )
        .then(([role]) => role),
      createDatabaseError,
    );
