import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { game } from "@partyround/db/schema/game";
import type { DatabaseError } from "../../core";
import type { Game, GameStatus } from "@partyround/schema";

export class GameRepository extends Context.Service<
  GameRepository,
  {
    readonly insert: () => Effect.Effect<Game, DatabaseError>;
    readonly findFirst: () => Effect.Effect<Game | undefined, DatabaseError>;
    readonly updateStatus: (status: GameStatus) => Effect.Effect<Game, DatabaseError>;
    readonly updateActiveRound: (args: {
      activeRound: number;
      status: GameStatus;
    }) => Effect.Effect<Game, DatabaseError>;
    readonly updateActiveRolePosition: (position: number) => Effect.Effect<Game, DatabaseError>;
  }
>()("GameRepository") {}

const mapRow = (row: typeof game.$inferSelect): Game => ({
  status: row.status as GameStatus,
  activeRound: row.activeRound ?? null,
  activeRolePosition: row.activeRolePosition ?? null,
});

export const GameRepositoryLive = Layer.effect(
  GameRepository,
  Effect.gen(function* () {
    const database = yield* Database;

    return {
      insert: () =>
        database.use(async (db) => {
          const [row] = await db.insert(game).values({}).returning();
          return mapRow(row);
        }),

      findFirst: () =>
        database.use(async (db) => {
          const rows = await db.select().from(game);
          return rows[0] ? mapRow(rows[0]) : undefined;
        }),

      updateStatus: (status) =>
        database.use(async (db) => {
          const [row] = await db.update(game).set({ status }).returning();
          return mapRow(row);
        }),

      updateActiveRound: ({ activeRound, status }) =>
        database.use(async (db) => {
          const [row] = await db.update(game).set({ activeRound, status }).returning();
          return mapRow(row);
        }),

      updateActiveRolePosition: (position) =>
        database.use(async (db) => {
          const [row] = await db.update(game).set({ activeRolePosition: position }).returning();
          return mapRow(row);
        }),
    };
  }),
);
