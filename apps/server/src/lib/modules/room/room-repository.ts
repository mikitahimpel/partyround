import { Context, Effect, Layer } from "effect";
import { Database } from "@partyround/db";
import { eq } from "drizzle-orm";
import { room } from "@partyround/db/schema/room";
import type { DatabaseError } from "../../core";
import type { Room, GameModeId, RoomSettings } from "@partyround/schema";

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

export class RoomRepository extends Context.Service<
  RoomRepository,
  {
    readonly insert: (values: RoomInsert) => Effect.Effect<Room, DatabaseError>;
    readonly findByCode: (code: string) => Effect.Effect<Room | undefined, DatabaseError>;
    readonly findByCreatedBy: (userId: string) => Effect.Effect<ReadonlyArray<Room>, DatabaseError>;
    readonly update: (
      code: string,
      values: Partial<{ name: string; status: string; settings: unknown }>,
    ) => Effect.Effect<Room | undefined, DatabaseError>;
  }
>()("RoomRepository") {}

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
});

export const RoomRepositoryLive = Layer.effect(
  RoomRepository,
  Effect.gen(function* () {
    const database = yield* Database;

    return {
      insert: (values) =>
        database.use(async (db) => {
          const dbValues: typeof room.$inferInsert = {
            ...values,
            settings: JSON.parse(JSON.stringify(values.settings)),
          };
          const [row] = await db.insert(room).values(dbValues).returning();
          return mapRow(row);
        }),

      findByCode: (code) =>
        database.use(async (db) => {
          const rows = await db.select().from(room).where(eq(room.code, code));
          return rows[0] ? mapRow(rows[0]) : undefined;
        }),

      findByCreatedBy: (userId) =>
        database.use(async (db) => {
          const rows = await db.select().from(room).where(eq(room.createdBy, userId));
          return rows.map(mapRow);
        }),

      update: (code, values) =>
        database.use(async (db) => {
          const updateData: Record<string, unknown> = { ...values, updatedAt: new Date() };
          const [row] = await db
            .update(room)
            .set(updateData)
            .where(eq(room.code, code))
            .returning();
          return row ? mapRow(row) : undefined;
        }),
    };
  }),
);
