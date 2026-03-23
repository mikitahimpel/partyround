import { Context, Effect, Layer } from "effect";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import { game } from "@party-games/db/schema/game";
import { DatabaseError } from "../../core";
import type { Game, GameStatus } from "@party-games/schema";

export class GameRepository extends Context.Tag("GameRepository")<
  GameRepository,
  {
    readonly insert: () => Effect.Effect<Game, DatabaseError>;
    readonly findFirst: () => Effect.Effect<Game | undefined, DatabaseError>;
    readonly updateStatus: (
      status: GameStatus,
    ) => Effect.Effect<Game, DatabaseError>;
    readonly updateActiveRound: (args: {
      activeRound: number;
      status: GameStatus;
    }) => Effect.Effect<Game, DatabaseError>;
    readonly updateActiveRolePosition: (
      position: number,
    ) => Effect.Effect<Game, DatabaseError>;
  }
>() {}

const mapRow = (row: typeof game.$inferSelect): Game => ({
  status: row.status as GameStatus,
  activeRound: row.activeRound ?? null,
  activeRolePosition: row.activeRolePosition ?? null,
});

export const GameRepositoryLive = Layer.effect(
  GameRepository,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle;

    return {
      insert: () =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(game).values({}).returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      findFirst: () =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(game);
            return rows[0] ? mapRow(rows[0]) : undefined;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateStatus: (status) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ status }).returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateActiveRound: ({ activeRound, status }) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRound, status }).returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateActiveRolePosition: (position) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRolePosition: position }).returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    };
  }),
);
