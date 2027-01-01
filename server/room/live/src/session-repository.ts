import { Context, Effect, Layer, Option, Schema } from "effect";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { Database, type SqliteDatabase } from "@partyround/server-db";
import { room } from "@partyround/server-db/schema/room";
import { roomSession } from "@partyround/server-db/schema/room-session";
import { GameModeId, RoomPack, SessionScore, type RoomSession } from "@partyround/schema";
import type { SessionPack, SessionStart } from "@partyround/server-room-contract";

type SessionRow = typeof roomSession.$inferSelect;

const decodePack = Schema.decodeUnknownOption(RoomPack);
const decodeScores = Schema.decodeUnknownOption(Schema.Array(SessionScore));
const isOfferedGame = Schema.is(GameModeId);

const withOptional = <K extends string, V>(key: K, value: V | null | undefined) =>
  (value === null || value === undefined ? {} : { [key]: value }) as Partial<Record<K, V>>;

// A session of a game the app no longer offers stays in the table and reads as missing, like
// its room.
const mapRow = (row: SessionRow): RoomSession | undefined => {
  if (!isOfferedGame(row.gameId)) return undefined;
  return {
    id: row.id,
    roomId: row.roomId,
    position: row.position,
    gameId: row.gameId,
    ...withOptional("packId", row.packId),
    ...withOptional("pack", Option.getOrUndefined(decodePack(row.pack))),
    ...withOptional("nightIndex", row.nightIndex),
    startedAt: row.startedAt,
    ...withOptional("endedAt", row.endedAt),
    ...withOptional("scores", Option.getOrUndefined(decodeScores(row.scores))),
  };
};

const mapRows = (rows: ReadonlyArray<SessionRow>) =>
  rows.flatMap((row) => {
    const session = mapRow(row);
    return session === undefined ? [] : [session];
  });

const packColumns = (pack: SessionPack | undefined) => ({
  packId: pack?.pack.packId ?? null,
  pack: pack === undefined ? null : JSON.parse(JSON.stringify(pack.pack)),
  round: pack?.round === undefined ? null : JSON.parse(JSON.stringify(pack.round)),
});

/** A session opened with the ids and times the caller chose. */
export type SessionOpening = SessionStart & {
  readonly id: string;
  readonly roomId: string;
  readonly at: number;
};

export class SessionRepository extends Context.Service<SessionRepository>()("SessionRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const byRoom = Effect.fn("SessionRepository.byRoom")(function* (roomId: string) {
      return yield* database.use(async (db) => {
        const rows = await db
          .select()
          .from(roomSession)
          .where(eq(roomSession.roomId, roomId))
          .orderBy(asc(roomSession.position));
        return mapRows(rows);
      });
    });

    const current = Effect.fn("SessionRepository.current")(function* (roomId: string) {
      return yield* database.use(async (db) => {
        const rows = await db
          .select({ session: roomSession })
          .from(room)
          .innerJoin(roomSession, eq(roomSession.id, room.currentSessionId))
          .where(eq(room.id, roomId));
        const [found] = rows;
        return found === undefined ? undefined : mapRow(found.session);
      });
    });

    const nextPosition = async (db: SqliteDatabase, roomId: string) => {
      const rows = await db
        .select({ position: roomSession.position })
        .from(roomSession)
        .where(eq(roomSession.roomId, roomId))
        .orderBy(desc(roomSession.position))
        .limit(1);
      return (rows[0]?.position ?? -1) + 1;
    };

    // D1 has no interactive transactions, so the writes go in the order that leaves the room
    // readable if one fails: the old session ends, the new one is written, and only then does
    // the room point at it and name its game.
    const open = Effect.fn("SessionRepository.open")(function* (opening: SessionOpening) {
      return yield* database.use(async (db) => {
        const stillOpen = and(eq(roomSession.roomId, opening.roomId), isNull(roomSession.endedAt));
        await db.update(roomSession).set({ endedAt: opening.at }).where(stillOpen);
        const position = await nextPosition(db, opening.roomId);
        const [row] = await db
          .insert(roomSession)
          .values({
            id: opening.id,
            roomId: opening.roomId,
            position,
            gameId: opening.gameId,
            ...packColumns(opening.pack),
            nightIndex: opening.nightIndex ?? null,
            startedAt: opening.at,
          })
          .returning();
        await db
          .update(room)
          .set({ currentSessionId: opening.id, mode: opening.gameId, updatedAt: new Date() })
          .where(eq(room.id, opening.roomId));
        return mapRow(row!)!;
      });
    });

    const end = Effect.fn("SessionRepository.end")(function* (sessionId: string, at: number) {
      return yield* database.use(async (db) => {
        const open = and(eq(roomSession.id, sessionId), isNull(roomSession.endedAt));
        await db.update(roomSession).set({ endedAt: at }).where(open);
        const rows = await db.select().from(roomSession).where(eq(roomSession.id, sessionId));
        return rows[0] === undefined ? undefined : mapRow(rows[0]);
      });
    });

    const setPack = Effect.fn("SessionRepository.setPack")(function* (
      sessionId: string,
      pack: SessionPack,
    ) {
      return yield* database.use(async (db) => {
        const [row] = await db
          .update(roomSession)
          .set(packColumns(pack))
          .where(eq(roomSession.id, sessionId))
          .returning();
        return row === undefined ? undefined : mapRow(row);
      });
    });

    const setScores = Effect.fn("SessionRepository.setScores")(function* (
      sessionId: string,
      scores: ReadonlyArray<SessionScore>,
    ) {
      yield* database.use((db) =>
        db
          .update(roomSession)
          .set({ scores: JSON.parse(JSON.stringify(scores)) })
          .where(eq(roomSession.id, sessionId)),
      );
    });

    return { byRoom, current, open, end, setPack, setScores };
  }),
}) {
  static readonly layer = Layer.effect(SessionRepository, SessionRepository.make);
}
