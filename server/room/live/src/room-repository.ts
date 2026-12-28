import { Context, Effect, Layer, Option, Schema } from "effect";
import { Database } from "@partyround/server-db";
import { eq } from "drizzle-orm";
import { room } from "@partyround/server-db/schema/room";
import { RoomPlan, type Room, type GameModeId, type RoomSettings } from "@partyround/schema";

export type RoomInsert = {
  id: string;
  code: string;
  name: string;
  mode: GameModeId;
  status: Room["status"];
  maxPlayers: number;
  createdBy: string;
  coverImageUrl: string | null;
  settings: RoomSettings;
  createdAt: Date;
  updatedAt: Date;
};

export type RoomUpdate = Partial<{
  name: string;
  status: string;
  settings: unknown;
  mode: GameModeId;
  plan: unknown;
}>;

const decodePlan = Schema.decodeUnknownOption(RoomPlan);

// A room opened by hand has no plan column; an unreadable plan reads as none rather than
// locking the room.
const planOf = (stored: unknown) => Option.getOrUndefined(decodePlan(stored));

const withPlan = (plan: RoomPlan | undefined) => (plan === undefined ? {} : { plan });

const mapRow = (row: typeof room.$inferSelect): Room => ({
  id: row.id,
  code: row.code,
  name: row.name,
  mode: row.mode as GameModeId,
  status: row.status as Room["status"],
  maxPlayers: row.maxPlayers,
  createdBy: row.createdBy,
  coverImageUrl: row.coverImageUrl ?? null,
  settings: (row.settings as RoomSettings) ?? { maxPlayers: row.maxPlayers },
  ...withPlan(planOf(row.plan)),
});

export class RoomRepository extends Context.Service<RoomRepository>()("RoomRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const insert = Effect.fn("RoomRepository.insert")(function* (values: RoomInsert) {
      return yield* database.use(async (db) => {
        const dbValues: typeof room.$inferInsert = {
          ...values,
          settings: JSON.parse(JSON.stringify(values.settings)),
        };
        const [row] = await db.insert(room).values(dbValues).returning();
        return mapRow(row);
      });
    });

    const findByCode = Effect.fn("RoomRepository.findByCode")(function* (code: string) {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(room).where(eq(room.code, code));
        return rows[0] ? mapRow(rows[0]) : undefined;
      });
    });

    const findByCreatedBy = Effect.fn("RoomRepository.findByCreatedBy")(function* (userId: string) {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(room).where(eq(room.createdBy, userId));
        return rows.map(mapRow);
      });
    });

    const update = Effect.fn("RoomRepository.update")(function* (code: string, values: RoomUpdate) {
      return yield* database.use(async (db) => {
        const updateData: Record<string, unknown> = { ...values, updatedAt: new Date() };
        const [row] = await db.update(room).set(updateData).where(eq(room.code, code)).returning();
        return row ? mapRow(row) : undefined;
      });
    });

    return { insert, findByCode, findByCreatedBy, update };
  }),
}) {
  static readonly layer = Layer.effect(RoomRepository, RoomRepository.make);
}
