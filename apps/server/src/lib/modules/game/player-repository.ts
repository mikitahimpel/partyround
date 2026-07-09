import { Context, Effect, Layer } from "effect";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import { eq } from "drizzle-orm";
import { player } from "@partyround/db/schema/player";
import { DatabaseError } from "../../core";
import type { PlayerStatus } from "@partyround/schema";

export type PlayerRow = {
  readonly userId: string;
  readonly displayName?: string | null;
  readonly isAdmin: boolean;
  readonly status: PlayerStatus;
};

export class PlayerRepository extends Context.Tag("PlayerRepository")<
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
>() {}

const mapRow = (row: typeof player.$inferSelect): PlayerRow => ({
  userId: row.userId,
  displayName: row.displayName,
  isAdmin: Boolean(row.isAdmin),
  status: row.status as PlayerStatus,
});

export const PlayerRepositoryLive = Layer.effect(
  PlayerRepository,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle;

    return {
      insert: (args) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(player).values(args).returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      findAll: () =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(player);
            return rows.map(mapRow);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      findByUserId: (userId) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(player).where(eq(player.userId, userId));
            return rows[0] ? mapRow(rows[0]) : undefined;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateStatus: (userId, status) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db
              .update(player)
              .set({ status })
              .where(eq(player.userId, userId))
              .returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      remove: (userId) =>
        Effect.tryPromise({
          try: async () => {
            await db.delete(player).where(eq(player.userId, userId));
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    };
  }),
);
