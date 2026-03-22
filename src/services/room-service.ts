import { Context, Effect, Layer } from "effect"
import { SqliteDrizzle } from "@effect/sql-drizzle/Sqlite"
import { eq } from "drizzle-orm"
import { room } from "@party-games/db/schema/room"
import type { Room, GameModeId, RoomSettings } from "@party-games/schema"

export class RoomNotFoundError {
  readonly _tag = "RoomNotFoundError"
  constructor(readonly code: string) {}
}

export class RoomFullError {
  readonly _tag = "RoomFullError"
  constructor(readonly code: string) {}
}

export class DatabaseError {
  readonly _tag = "DatabaseError"
  constructor(readonly message: string) {}
}

const generateRoomCode = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export class RoomService extends Context.Tag("RoomService")<
  RoomService,
  {
    readonly create: (args: {
      name: string
      mode: GameModeId
      settings: RoomSettings
      createdBy: string
    }) => Effect.Effect<Room, DatabaseError>

    readonly getByCode: (code: string) => Effect.Effect<Room, RoomNotFoundError | DatabaseError>

    readonly listByUser: (userId: string) => Effect.Effect<ReadonlyArray<Room>, DatabaseError>
  }
>() {}

export const RoomServiceLive = Layer.effect(
  RoomService,
  Effect.gen(function* () {
    const db = yield* SqliteDrizzle

    const mapRow = (row: typeof room.$inferSelect): Room => ({
      id: row.id,
      code: row.code,
      name: row.name,
      mode: row.mode as GameModeId,
      status: row.status as Room["status"],
      maxPlayers: row.maxPlayers,
      createdBy: row.createdBy,
      coverImageUrl: row.coverImageUrl,
      settings: (row.settings as RoomSettings) ?? { maxPlayers: row.maxPlayers },
    })

    return {
      create: ({ name, mode, settings, createdBy }) =>
        Effect.tryPromise({
          try: async () => {
            const id = crypto.randomUUID()
            const code = generateRoomCode()
            const now = new Date()

            const [row] = await db
              .insert(room)
              .values({
                id,
                code,
                name,
                mode,
                status: "created",
                maxPlayers: settings.maxPlayers,
                createdBy,
                coverImageUrl: null,
                settings: settings as any,
                createdAt: now,
                updatedAt: now,
              })
              .returning()

            return mapRow(row)
          },
          catch: (e) => new DatabaseError(String(e)),
        }),

      getByCode: (code) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db.select().from(room).where(eq(room.code, code))
            if (rows.length === 0) throw new RoomNotFoundError(code)
            return mapRow(rows[0])
          },
          catch: (e) => {
            if (e instanceof RoomNotFoundError) return e
            return new DatabaseError(String(e))
          },
        }).pipe(
          Effect.flatMap((result) =>
            result instanceof RoomNotFoundError
              ? Effect.fail(result)
              : Effect.succeed(result),
          ),
        ),

      listByUser: (userId) =>
        Effect.tryPromise({
          try: async () => {
            const rows = await db
              .select()
              .from(room)
              .where(eq(room.createdBy, userId))
            return rows.map(mapRow)
          },
          catch: (e) => new DatabaseError(String(e)),
        }),
    }
  }),
)
