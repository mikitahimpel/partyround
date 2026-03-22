import { Context, Effect, Layer } from "effect";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import { game } from "@party-games/db/schema/game";
import { DatabaseError } from "../../core";
import type { GameStatus } from "@party-games/schema";

export class GameRepository extends Context.Tag("GameRepository")<
  GameRepository,
  {
    readonly insert: () => Effect.Effect<typeof game.$inferSelect, DatabaseError>;
    readonly findFirst: () => Effect.Effect<typeof game.$inferSelect | undefined, DatabaseError>;
    readonly updateStatus: (
      status: GameStatus,
    ) => Effect.Effect<typeof game.$inferSelect, DatabaseError>;
    readonly updateActiveRound: (args: {
      activeRound: number;
      status: GameStatus;
    }) => Effect.Effect<typeof game.$inferSelect, DatabaseError>;
    readonly updateActiveRolePosition: (
      position: number,
    ) => Effect.Effect<typeof game.$inferSelect, DatabaseError>;
  }
>() {}

export const GameRepositoryLive = Layer.effect(
  GameRepository,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle;

    return {
      insert: () =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(game).values({}).returning();
            return row;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      findFirst: () =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(game);
            return rows[0];
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateStatus: (status) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ status }).returning();
            return row;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateActiveRound: ({ activeRound, status }) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRound, status }).returning();
            return row;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      updateActiveRolePosition: (position) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.update(game).set({ activeRolePosition: position }).returning();
            return row;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    };
  }),
);
