import { Context, Effect, Layer, Option } from "effect";
import { and, eq, lte } from "drizzle-orm";
import { Database, displayPairing } from "@partyround/server-db";
import type { DisplayPairing } from "@partyround/protocol-display";

type Row = typeof displayPairing.$inferSelect;
type Status = Row["status"];

export interface StoredDisplay {
  readonly id: string;
  readonly tokenHash: string;
  readonly roomCode: string | null;
  readonly pairedAt: number | null;
  readonly pairing: DisplayPairing;
}

export interface NewDisplay {
  readonly id: string;
  readonly tokenHash: string;
  readonly code: string;
  readonly expiresAt: number;
  readonly createdAt: number;
}

const STATUS_BY_TAG = {
  Unpaired: "unpaired",
  Paired: "paired",
  Expired: "expired",
  Revoked: "revoked",
} as const satisfies Record<DisplayPairing["_tag"], Status>;

export const statusOf = (pairing: DisplayPairing): Status => STATUS_BY_TAG[pairing._tag];

const pairingOf = (row: Row): DisplayPairing => {
  if (row.status === "unpaired")
    return { _tag: "Unpaired", code: row.code, expiresAt: row.expiresAt };
  if (row.status === "paired") return { _tag: "Paired", roomCode: row.roomCode ?? "" };
  if (row.status === "expired") return { _tag: "Expired" };
  return { _tag: "Revoked" };
};

const toStored = (row: Row): StoredDisplay => ({
  id: row.id,
  tokenHash: row.tokenHash,
  roomCode: row.roomCode,
  pairedAt: row.pairedAt,
  pairing: pairingOf(row),
});

// Revoking keeps the room code, so the host can still see which room a display belonged to.
const changesFor = (next: DisplayPairing, now: number): Partial<Row> => {
  if (next._tag === "Paired") return { status: "paired", roomCode: next.roomCode, pairedAt: now };
  return { status: statusOf(next) };
};

export class DisplayRepository extends Context.Service<DisplayRepository>()("DisplayRepository", {
  make: Effect.gen(function* () {
    const database = yield* Database;

    const insert = Effect.fn("DisplayRepository.insert")(function* (display: NewDisplay) {
      yield* database.use((db) =>
        db.insert(displayPairing).values({ ...display, status: "unpaired" }),
      );
    });

    const findById = Effect.fn("DisplayRepository.findById")(function* (id: string) {
      const rows = yield* database.use((db) =>
        db.select().from(displayPairing).where(eq(displayPairing.id, id)),
      );
      return Option.map(Option.fromNullishOr(rows[0]), toStored);
    });

    const findOpenByCode = Effect.fn("DisplayRepository.findOpenByCode")(function* (code: string) {
      const rows = yield* database.use((db) =>
        db
          .select()
          .from(displayPairing)
          .where(and(eq(displayPairing.code, code), eq(displayPairing.status, "unpaired"))),
      );
      return Option.map(Option.fromNullishOr(rows[0]), toStored);
    });

    const listPaired = Effect.fn("DisplayRepository.listPaired")(function* (roomCode: string) {
      const rows = yield* database.use((db) =>
        db
          .select()
          .from(displayPairing)
          .where(and(eq(displayPairing.roomCode, roomCode), eq(displayPairing.status, "paired"))),
      );
      return rows.map(toStored);
    });

    // Compare-and-set on the status, so two hosts claiming one code cannot both win.
    const replace = Effect.fn("DisplayRepository.replace")(function* (
      current: StoredDisplay,
      next: DisplayPairing,
      now: number,
    ) {
      const matching = and(
        eq(displayPairing.id, current.id),
        eq(displayPairing.status, statusOf(current.pairing)),
      );
      const rows = yield* database.use((db) =>
        db
          .update(displayPairing)
          .set(changesFor(next, now))
          .where(matching)
          .returning({ id: displayPairing.id }),
      );
      return rows.length > 0;
    });

    const expireOpen = Effect.fn("DisplayRepository.expireOpen")(function* (now: number) {
      yield* database.use((db) =>
        db
          .update(displayPairing)
          .set({ status: "expired" })
          .where(and(eq(displayPairing.status, "unpaired"), lte(displayPairing.expiresAt, now))),
      );
    });

    return { insert, findById, findOpenByCode, listPaired, replace, expireOpen };
  }),
}) {
  static readonly layer = Layer.effect(DisplayRepository, DisplayRepository.make);
}
