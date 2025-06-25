import { ResultAsync } from "neverthrow";
import { Database, schema } from "../../infra/db";
import { createDatabaseError } from "../../common/errors";
import { eq } from "drizzle-orm";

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
        .returning(),
      createDatabaseError,
    ).map(([role]) => role);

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
