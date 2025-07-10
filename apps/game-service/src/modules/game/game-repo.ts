import { ResultAsync } from "neverthrow";
import { eq } from "drizzle-orm";
import type { GameStatus, StartedGame } from "@who-am-i/core";
import { type Database, schema } from "../../infra/db";
import { createDatabaseError } from "../../common/errors";

export const buildCreateGameRepo =
  ({ db }: { db: Database }) =>
  () =>
    ResultAsync.fromPromise(
      db
        .insert(schema.game)
        .values({})
        .returning()
        .then(([game]) => game),
      createDatabaseError,
    );

export const buildGetGameRepo =
  ({ db }: { db: Database }) =>
  () =>
    ResultAsync.fromPromise(db.query.game.findFirst(), createDatabaseError);

export const buildGetPlayerByUserIdRepo =
  ({ db }: { db: Database }) =>
  ({ userId }: { userId: string }) =>
    ResultAsync.fromPromise(
      db
        .select()
        .from(schema.player)
        .where(eq(schema.player.userId, userId))
        .then(([player]) => player),
      createDatabaseError,
    );

export const buildUpdateGameStatusRepo =
  ({ db }: { db: Database }) =>
  ({ status }: { status: GameStatus }) =>
    ResultAsync.fromPromise(
      db
        .update(schema.game)
        .set({ status })
        .returning()
        .then(([game]) => game as StartedGame),
      createDatabaseError,
    );

export const buildUpdateGameActiveRoleRepo =
  ({ db }: { db: Database }) =>
  ({ activeRolePosition }: { activeRolePosition: number }) =>
    ResultAsync.fromPromise(
      db
        .update(schema.game)
        .set({
          activeRolePosition,
        })
        .returning()
        .then(([updatedGame]) => updatedGame as StartedGame),
      createDatabaseError,
    );
