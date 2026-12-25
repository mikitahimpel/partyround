import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { eq } from "drizzle-orm";
import { player } from "@partyround/db/schema/player";
import type { PlayerStatus } from "@partyround/schema";

export type PlayerRow = {
  readonly userId: string;
  readonly displayName?: string | null;
  readonly isAdmin: boolean;
  readonly status: PlayerStatus;
};

export type PlayerInsert = {
  readonly userId: string;
  readonly displayName?: string;
  readonly isAdmin: boolean;
  readonly status: PlayerStatus;
};

const mapRow = (row: typeof player.$inferSelect): PlayerRow => ({
  userId: row.userId,
  displayName: row.displayName,
  isAdmin: Boolean(row.isAdmin),
  status: row.status as PlayerStatus,
});

export class PlayerRepository extends Context.Service<PlayerRepository>()("PlayerRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const insert = Effect.fn("PlayerRepository.insert")(function* (values: PlayerInsert) {
      return yield* database.use(async (db) => {
        const [row] = await db.insert(player).values(values).returning();
        return mapRow(row);
      });
    });

    const findAll = Effect.fn("PlayerRepository.findAll")(function* () {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(player);
        return rows.map(mapRow);
      });
    });

    const findByUserId = Effect.fn("PlayerRepository.findByUserId")(function* (userId: string) {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(player).where(eq(player.userId, userId));
        return rows[0] ? mapRow(rows[0]) : undefined;
      });
    });

    const updateStatus = Effect.fn("PlayerRepository.updateStatus")(function* (
      userId: string,
      status: PlayerStatus,
    ) {
      return yield* database.use(async (db) => {
        const [row] = await db
          .update(player)
          .set({ status })
          .where(eq(player.userId, userId))
          .returning();
        return mapRow(row);
      });
    });

    const remove = Effect.fn("PlayerRepository.remove")(function* (userId: string) {
      yield* database.use(async (db) => {
        await db.delete(player).where(eq(player.userId, userId));
      });
    });

    return { insert, findAll, findByUserId, updateStatus, remove };
  }),
}) {
  static readonly layer = Layer.effect(PlayerRepository, PlayerRepository.make);
}
