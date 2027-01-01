import { Context, Effect, Layer, Option, Schema } from "effect";
import { Database, type SqliteDatabase } from "@partyround/server-db";
import { and, count, eq, inArray, isNotNull } from "drizzle-orm";
import { room } from "@partyround/server-db/schema/room";
import { roomSession } from "@partyround/server-db/schema/room-session";
import { queuesOf } from "./queue-repository";
import {
  GameModeId,
  RoomPlan,
  type Room,
  type RoomCurrentSession,
  type RoomSettings,
} from "@partyround/schema";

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

type RoomRow = typeof room.$inferSelect;

const isOfferedGame = Schema.is(GameModeId);

// Rooms of a game the app no longer offers stay in the table untouched and read as missing.
const isOffered = (row: RoomRow) => isOfferedGame(row.mode);

const mapRow = (row: RoomRow): Room => ({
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
  updatedAt: row.updatedAt.toISOString(),
});

type SessionRow = typeof roomSession.$inferSelect;

const currentOf = (row: SessionRow): RoomCurrentSession | undefined => {
  if (!isOfferedGame(row.gameId)) return undefined;
  return {
    id: row.id,
    gameId: row.gameId,
    position: row.position,
    startedAt: row.startedAt,
    ...(row.endedAt === null ? {} : { endedAt: row.endedAt }),
  };
};

const withSession = (
  mapped: Room,
  current: RoomCurrentSession | undefined,
  gamesPlayed: number,
): Room =>
  current === undefined
    ? { ...mapped, gamesPlayed }
    : { ...mapped, currentSession: current, gamesPlayed };

// Each room with the game on its table and how many games it finished: two reads for any
// number of rooms.
const withSessions = async (
  db: SqliteDatabase,
  rows: ReadonlyArray<RoomRow>,
): Promise<ReadonlyArray<Room>> => {
  if (rows.length === 0) return [];
  const currentIds = rows.flatMap((row) => (row.currentSessionId ? [row.currentSessionId] : []));
  const sessions =
    currentIds.length === 0
      ? []
      : await db.select().from(roomSession).where(inArray(roomSession.id, currentIds));
  const roomIds = rows.map((row) => row.id);
  const finished = await db
    .select({ roomId: roomSession.roomId, games: count() })
    .from(roomSession)
    .where(and(inArray(roomSession.roomId, roomIds), isNotNull(roomSession.scores)))
    .groupBy(roomSession.roomId);
  const queues = await queuesOf(db, roomIds);
  const currentById = new Map(sessions.map((session) => [session.id, session]));
  const playedByRoom = new Map(finished.map((entry) => [entry.roomId, entry.games]));
  return rows.map((row) => {
    const session = row.currentSessionId ? currentById.get(row.currentSessionId) : undefined;
    const current = session === undefined ? undefined : currentOf(session);
    const room = withSession(mapRow(row), current, playedByRoom.get(row.id) ?? 0);
    return { ...room, queue: queues.get(row.id) ?? [] };
  });
};

const firstOf = (rooms: ReadonlyArray<Room>) => rooms[0];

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
        return firstOf(await withSessions(db, rows.filter(isOffered)));
      });
    });

    const findByCreatedBy = Effect.fn("RoomRepository.findByCreatedBy")(function* (userId: string) {
      return yield* database.use(async (db) => {
        const rows = await db.select().from(room).where(eq(room.createdBy, userId));
        return withSessions(db, rows.filter(isOffered));
      });
    });

    const update = Effect.fn("RoomRepository.update")(function* (code: string, values: RoomUpdate) {
      return yield* database.use(async (db) => {
        const updateData: Record<string, unknown> = { ...values, updatedAt: new Date() };
        const offered = and(eq(room.code, code), inArray(room.mode, [...GameModeId.literals]));
        const rows = await db.update(room).set(updateData).where(offered).returning();
        return firstOf(await withSessions(db, rows));
      });
    });

    return { insert, findByCode, findByCreatedBy, update };
  }),
}) {
  static readonly layer = Layer.effect(RoomRepository, RoomRepository.make);
}
