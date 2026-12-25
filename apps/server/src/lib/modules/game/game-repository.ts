import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { game } from "@partyround/db/schema/game";
import type { Game, GameStatus } from "@partyround/schema";

export type ActiveRoundUpdate = {
  readonly activeRound: number;
  readonly status: GameStatus;
};

const mapRow = (row: typeof game.$inferSelect): Game => ({
  status: row.status as GameStatus,
  activeRound: row.activeRound ?? null,
  activeRolePosition: row.activeRolePosition ?? null,
});

export class GameRepository extends Context.Service<GameRepository>()("GameRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const insert = Effect.fn("GameRepository.insert")(function* () {
      return yield* database.use(async (db) => {
        const [row] = await db.insert(game).values({}).returning();
        return mapRow(row);
      });
    });

    const findFirst = Effect.fn("GameRepository.findFirst")(function* () {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(game);
        return rows[0] ? mapRow(rows[0]) : undefined;
      });
    });

    const updateStatus = Effect.fn("GameRepository.updateStatus")(function* (status: GameStatus) {
      return yield* database.use(async (db) => {
        const [row] = await db.update(game).set({ status }).returning();
        return mapRow(row);
      });
    });

    const updateActiveRound = Effect.fn("GameRepository.updateActiveRound")(function* (
      update: ActiveRoundUpdate,
    ) {
      return yield* database.use(async (db) => {
        const [row] = await db.update(game).set(update).returning();
        return mapRow(row);
      });
    });

    const updateActiveRolePosition = Effect.fn("GameRepository.updateActiveRolePosition")(
      function* (position: number) {
        return yield* database.use(async (db) => {
          const [row] = await db.update(game).set({ activeRolePosition: position }).returning();
          return mapRow(row);
        });
      },
    );

    return { insert, findFirst, updateStatus, updateActiveRound, updateActiveRolePosition };
  }),
}) {
  static readonly layer = Layer.effect(GameRepository, GameRepository.make);
}
