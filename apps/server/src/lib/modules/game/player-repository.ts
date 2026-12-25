import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { eq } from "drizzle-orm";
import { player } from "@partyround/db/schema/player";
import type { DatabaseError } from "../../core";
import type { PlayerStatus } from "@partyround/schema";

export type PlayerRow = {
  readonly userId: string;
  readonly displayName?: string | null;
  readonly isAdmin: boolean;
  readonly status: PlayerStatus;
};

export class PlayerRepository extends Context.Service<
  PlayerRepository,
  {
    readonly insert: (args: {
      userId: string;
      displayName?: string;
      isAdmin: boolean;
      status: PlayerStatus;
    }) => Effect.Effect<PlayerRow, DatabaseError>;
    readonly findAll: () => Effect.Effect<ReadonlyArray<PlayerRow>, DatabaseError>;
    readonly findByUserId: (userId: string) => Effect.Effect<PlayerRow | undefined, DatabaseError>;
    readonly updateStatus: (
      userId: string,
      status: PlayerStatus,
    ) => Effect.Effect<PlayerRow, DatabaseError>;
    readonly remove: (userId: string) => Effect.Effect<void, DatabaseError>;
  }
>()("PlayerRepository") {}

const mapRow = (row: typeof player.$inferSelect): PlayerRow => ({
  userId: row.userId,
  displayName: row.displayName,
  isAdmin: Boolean(row.isAdmin),
  status: row.status as PlayerStatus,
});

export const PlayerRepositoryLive = Layer.effect(
  PlayerRepository,
  Effect.gen(function* () {
    const database = yield* Database;

    return {
      insert: (args) =>
        database.use(async (db) => {
          const [row] = await db.insert(player).values(args).returning();
          return mapRow(row);
        }),

      findAll: () =>
        database.use(async (db) => {
          const rows = await db.select().from(player);
          return rows.map(mapRow);
        }),

      findByUserId: (userId) =>
        database.use(async (db) => {
          const rows = await db.select().from(player).where(eq(player.userId, userId));
          return rows[0] ? mapRow(rows[0]) : undefined;
        }),

      updateStatus: (userId, status) =>
        database.use(async (db) => {
          const [row] = await db
            .update(player)
            .set({ status })
            .where(eq(player.userId, userId))
            .returning();
          return mapRow(row);
        }),

      remove: (userId) =>
        database.use(async (db) => {
          await db.delete(player).where(eq(player.userId, userId));
        }),
    };
  }),
);
