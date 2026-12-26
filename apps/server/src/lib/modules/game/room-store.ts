import { Context, Effect, Layer, Option, Schema } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import type { AnyGameDefinition } from "@partyround/game-core";
import { gameFor } from "@partyround/games";
import { GameModeId } from "@partyround/schema";
import { codecsFor, type RoomRecord } from "./game-codecs";
import { RoomStoreError } from "./room-errors";

export interface StoredRoom {
  readonly definition: AnyGameDefinition;
  readonly record: RoomRecord;
}

const StoredRow = Schema.Struct({ mode: GameModeId, record: Schema.String });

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

    const save = Effect.fn("RoomStore.save")(function* (room: StoredRoom) {
      const recordJson = Schema.fromJsonString(codecsFor(room.definition).record);
      const encoded = yield* Schema.encodeEffect(recordJson)(room.record).pipe(
        Effect.mapError(toStoreError),
      );
      yield* ensureTable;
      const mode = room.definition.id;
      yield* sql`INSERT INTO room_record (id, mode, record) VALUES (1, ${mode}, ${encoded})
        ON CONFLICT(id) DO UPDATE SET mode = excluded.mode, record = excluded.record`.pipe(
        Effect.mapError(toStoreError),
      );
    });

    return { load, save };
  }),
}) {
  static readonly layer = Layer.effect(RoomStore, RoomStore.make);
}
