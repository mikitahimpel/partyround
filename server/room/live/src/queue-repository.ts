import { Context, Effect, Layer, Option, Schema } from "effect";
import { and, asc, eq, inArray } from "drizzle-orm";
import { Database, type SqliteDatabase } from "@partyround/server-db";
import { packs } from "@partyround/server-db/schema/library";
import { roomQueue } from "@partyround/server-db/schema/room-queue";
import { builtInPack, RoundSettingsBody } from "@partyround/games";
import { GameModeId } from "@partyround/schema";
import type { QueueEntry, QueueRequest } from "@partyround/server-room-contract";

type QueueRow = typeof roomQueue.$inferSelect;

const isOfferedGame = Schema.is(GameModeId);
const decodeRound = Schema.decodeUnknownOption(RoundSettingsBody);

// The games' built-in packs live in the app, not in the library's table, so their titles come
// from the registry.
const titleOf = (packId: string | null, saved: string | null) => {
  if (saved !== null || packId === null) return saved;
  return builtInPack(packId)?.title ?? null;
};

// A queued game of a game the app no longer offers stays in the table and reads as missing.
const entryOf = (row: QueueRow, savedTitle: string | null): QueueEntry | undefined => {
  if (!isOfferedGame(row.gameId)) return undefined;
  const packTitle = titleOf(row.packId, savedTitle);
  const round = Option.getOrUndefined(decodeRound(row.round));
  return {
    id: row.id,
    gameId: row.gameId,
    ...(row.packId === null ? {} : { packId: row.packId }),
    ...(packTitle === null ? {} : { packTitle }),
    ...(round === undefined ? {} : { round }),
  };
};

const selectQueues = (db: SqliteDatabase, roomIds: ReadonlyArray<string>) =>
  db
    .select({ row: roomQueue, packTitle: packs.title })
    .from(roomQueue)
    .leftJoin(packs, eq(packs.id, roomQueue.packId))
    .where(inArray(roomQueue.roomId, [...roomIds]))
    .orderBy(asc(roomQueue.position), asc(roomQueue.addedAt));

/** Each room's queue, first to last, for any number of rooms at once. */
export const queuesOf = async (db: SqliteDatabase, roomIds: ReadonlyArray<string>) => {
  const byRoom = new Map<string, Array<QueueEntry>>();
  if (roomIds.length === 0) return byRoom;
  for (const { row, packTitle } of await selectQueues(db, roomIds)) {
    const entry = entryOf(row, packTitle);
    if (entry === undefined) continue;
    byRoom.set(row.roomId, [...(byRoom.get(row.roomId) ?? []), entry]);
  }
  return byRoom;
};

/** A game added to a room's queue, with the id and time the caller chose. */
export type QueueAddition = QueueRequest & {
  readonly id: string;
  readonly roomId: string;
  readonly at: number;
};

export class QueueRepository extends Context.Service<QueueRepository>()("QueueRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const list = Effect.fn("QueueRepository.list")(function* (roomId: string) {
      return yield* database.use(async (db) => (await queuesOf(db, [roomId])).get(roomId) ?? []);
    });

    const add = Effect.fn("QueueRepository.add")(function* (addition: QueueAddition) {
      return yield* database.use(async (db) => {
        const queued = (await queuesOf(db, [addition.roomId])).get(addition.roomId) ?? [];
        await db.insert(roomQueue).values({
          id: addition.id,
          roomId: addition.roomId,
          position: queued.length,
          gameId: addition.gameId,
          packId: addition.packId ?? null,
          round: addition.round === undefined ? null : JSON.parse(JSON.stringify(addition.round)),
          addedAt: addition.at,
        });
        const after = (await queuesOf(db, [addition.roomId])).get(addition.roomId) ?? [];
        return after.find((entry) => entry.id === addition.id);
      });
    });

    const remove = Effect.fn("QueueRepository.remove")(function* (roomId: string, id: string) {
      yield* database.use((db) =>
        db.delete(roomQueue).where(and(eq(roomQueue.roomId, roomId), eq(roomQueue.id, id))),
      );
    });

    // Positions are rewritten one by one: D1 has no interactive transactions, and a reader
    // between two writes sees an order that is still whole, only not yet the new one.
    const reorder = Effect.fn("QueueRepository.reorder")(function* (
      roomId: string,
      ids: ReadonlyArray<string>,
    ) {
      return yield* database.use(async (db) => {
        const queued = (await queuesOf(db, [roomId])).get(roomId) ?? [];
        const named = ids.filter((id) => queued.some((entry) => entry.id === id));
        const rest = queued.map((entry) => entry.id).filter((id) => !named.includes(id));
        const order = [...named, ...rest];
        for (const [position, id] of order.entries()) {
          await db
            .update(roomQueue)
            .set({ position })
            .where(and(eq(roomQueue.roomId, roomId), eq(roomQueue.id, id)));
        }
        return (await queuesOf(db, [roomId])).get(roomId) ?? [];
      });
    });

    return { list, add, remove, reorder };
  }),
}) {
  static readonly layer = Layer.effect(QueueRepository, QueueRepository.make);
}
