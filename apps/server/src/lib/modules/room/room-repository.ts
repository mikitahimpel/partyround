import { Context, Effect, Layer } from "effect";
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite";
import { eq } from "drizzle-orm";
import { room } from "@party-games/db/schema/room";
import { DatabaseError } from "../../core";
import type { Room, GameModeId, RoomSettings } from "@party-games/schema";

export class RoomRepository extends Context.Tag("RoomRepository")<
  RoomRepository,
  {
    readonly insert: (values: typeof room.$inferInsert) => Effect.Effect<Room, DatabaseError>;
    readonly findByCode: (code: string) => Effect.Effect<Room | undefined, DatabaseError>;
    readonly findByCreatedBy: (userId: string) => Effect.Effect<ReadonlyArray<Room>, DatabaseError>;
    readonly update: (
      code: string,
      values: Partial<Pick<typeof room.$inferInsert, "name" | "status" | "settings">>,
    ) => Effect.Effect<Room | undefined, DatabaseError>;
  }
>() {}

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
    const db = yield* SqliteDrizzle;

    return {
      insert: (values) =>
        Effect.tryPromise({
          try: async () => {
            const [row] = await db.insert(room).values(values).returning();
            return mapRow(row);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      findByCode: (code) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(room).where(eq(room.code, code));
            return rows[0] ? mapRow(rows[0]) : undefined;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      findByCreatedBy: (userId) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(room).where(eq(room.createdBy, userId));
            return rows.map(mapRow);
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),

      update: (code, values) =>
        Effect.tryPromise({
          try: async () => {
            const updateData: Record<string, unknown> = { ...values, updatedAt: new Date() };
            const [row] = await db
              .update(room)
              .set(updateData)
              .where(eq(room.code, code))
              .returning();
            return row ? mapRow(row) : undefined;
          },
          catch: (e): DatabaseError => new DatabaseError({ message: String(e) }),
        }),
    };
  }),
);
