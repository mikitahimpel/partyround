import { ResultAsync } from "neverthrow";
import { Database, schema } from "../../infra/db";
import { createDatabaseError } from "../../common/errors";
import { and, eq, isNull } from "drizzle-orm";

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
    );
