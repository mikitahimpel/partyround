import { Context, Effect, Layer, Option, Schema } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import { RoomMeta, type AnyGameDefinition } from "@partyround/game-sdk";
import { gameFor } from "@partyround/games";
import { GameModeId } from "@partyround/schema";
import { codecsFor, type RoomRecord } from "./game-codecs";
import { RoomStoreError } from "./room-errors";

export interface StoredRoom {
  readonly definition: AnyGameDefinition;
  readonly record: RoomRecord;
}

const StoredRow = Schema.Struct({ mode: GameModeId, record: Schema.String });

const MetaJson = Schema.fromJsonString(RoomMeta);
const decodeMeta = Schema.decodeUnknownEffect(MetaJson);
const encodeMeta = Schema.encodeEffect(MetaJson);

const toStoreError = (error: unknown) => new RoomStoreError({ message: String(error) });

export class RoomStore extends Context.Service<RoomStore>()("RoomStore", {
  make: Effect.gen(function* () {
    const sql = yield* SqlClient;

    // One row per Durable Object: the room's whole state is one encoded record. The table is
    // ensured on every call because the idle alarm's deleteAll drops it with everything else.
    const ensureTable = sql`CREATE TABLE IF NOT EXISTS room_record (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      mode TEXT NOT NULL,
      record TEXT NOT NULL
    )`.pipe(Effect.mapError(toStoreError));

    const decodeRow = Effect.fn("RoomStore.decodeRow")(function* (row: unknown) {
      const stored = yield* Schema.decodeUnknownEffect(StoredRow)(row);
      const definition = gameFor(stored.mode);
      const recordJson = Schema.fromJsonString(codecsFor(definition).record);
      const record = yield* Schema.decodeUnknownEffect(recordJson)(stored.record);
      return { definition, record } satisfies StoredRoom;
    });

    const load = Effect.fn("RoomStore.load")(function* () {
      yield* ensureTable;
      const rows = yield* sql`SELECT mode, record FROM room_record WHERE id = 1`.pipe(
        Effect.mapError(toStoreError),
      );
      if (rows.length === 0) return Option.none<StoredRoom>();
      const stored = yield* decodeRow(rows[0]).pipe(Effect.mapError(toStoreError));
      return Option.some(stored);
    });

    const encodeRecord = (room: StoredRoom) => {
      const recordJson = Schema.fromJsonString(codecsFor(room.definition).record);
      return Schema.encodeEffect(recordJson)(room.record).pipe(Effect.mapError(toStoreError));
    };

    const save = Effect.fn("RoomStore.save")(function* (room: StoredRoom) {
      const encoded = yield* encodeRecord(room);
      yield* ensureTable;
      const mode = room.definition.id;
      yield* sql`INSERT INTO room_record (id, mode, record) VALUES (1, ${mode}, ${encoded})
        ON CONFLICT(id) DO UPDATE SET mode = excluded.mode, record = excluded.record`.pipe(
        Effect.mapError(toStoreError),
      );
    });

    // A game night sets each game it leaves aside here, by its position in the night.
    const ensureShelf = sql`CREATE TABLE IF NOT EXISTS room_shelf (
      slot INTEGER PRIMARY KEY,
      mode TEXT NOT NULL,
      record TEXT NOT NULL
    )`.pipe(Effect.mapError(toStoreError));

    const shelve = Effect.fn("RoomStore.shelve")(function* (slot: number, room: StoredRoom) {
      const encoded = yield* encodeRecord(room);
      yield* ensureShelf;
      const mode = room.definition.id;
      yield* sql`INSERT INTO room_shelf (slot, mode, record) VALUES (${slot}, ${mode}, ${encoded})
        ON CONFLICT(slot) DO UPDATE SET mode = excluded.mode, record = excluded.record`.pipe(
        Effect.mapError(toStoreError),
      );
    });

    const takeShelved = Effect.fn("RoomStore.takeShelved")(function* (slot: number) {
      yield* ensureShelf;
      const rows = yield* sql`SELECT mode, record FROM room_shelf WHERE slot = ${slot}`.pipe(
        Effect.mapError(toStoreError),
      );
      if (rows.length === 0) return Option.none<StoredRoom>();
      const stored = yield* decodeRow(rows[0]).pipe(Effect.mapError(toStoreError));
      yield* sql`DELETE FROM room_shelf WHERE slot = ${slot}`.pipe(Effect.mapError(toStoreError));
      return Option.some(stored);
    });

    // What the room keeps across its games (members, results). The idle alarm keeps this
    // table when it forgets the game on the table.
    const ensureMeta = sql`CREATE TABLE IF NOT EXISTS room_meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      meta TEXT NOT NULL
    )`.pipe(Effect.mapError(toStoreError));

    const loadMeta = Effect.fn("RoomStore.loadMeta")(function* () {
      yield* ensureMeta;
      const rows = yield* sql<{ meta: string }>`SELECT meta FROM room_meta WHERE id = 1`.pipe(
        Effect.mapError(toStoreError),
      );
      if (rows.length === 0) return Option.none<RoomMeta>();
      const meta = yield* decodeMeta(rows[0]!.meta).pipe(Effect.mapError(toStoreError));
      return Option.some(meta);
    });

    const saveMeta = Effect.fn("RoomStore.saveMeta")(function* (meta: RoomMeta) {
      const encoded = yield* encodeMeta(meta).pipe(Effect.mapError(toStoreError));
      yield* ensureMeta;
      yield* sql`INSERT INTO room_meta (id, meta) VALUES (1, ${encoded})
        ON CONFLICT(id) DO UPDATE SET meta = excluded.meta`.pipe(Effect.mapError(toStoreError));
    });

    return { load, save, shelve, takeShelved, loadMeta, saveMeta };
  }),
}) {
  static readonly layer = Layer.effect(RoomStore, RoomStore.make);
}
