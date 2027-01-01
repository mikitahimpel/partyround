import { Context, Effect, Layer, Option } from "effect";
import { and, eq, inArray, lte } from "drizzle-orm";
import { Database, displayPairing, hostOpenRoom } from "@partyround/server-db";
import type { DisplayPairing } from "@partyround/protocol-display";

type Row = typeof displayPairing.$inferSelect;
type Status = Row["status"];

/** What a display's row holds; `Linked` is never stored, the service works it out. */
export type StoredPairing = Exclude<DisplayPairing, { readonly _tag: "Linked" }>;

export interface StoredDisplay {
  readonly id: string;
  readonly tokenHash: string;
  readonly roomCode: string | null;
  readonly pairedAt: number | null;
  readonly pairing: StoredPairing;
  /** The host this TV is linked to, if any. */
  readonly ownerUserId: string | null;
  readonly linkedAt: number | null;
  /** When the code the TV shows to be linked stops working. */
  readonly linkExpiresAt: number | null;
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
} as const satisfies Record<StoredPairing["_tag"], Status>;

export const statusOf = (pairing: StoredPairing): Status => STATUS_BY_TAG[pairing._tag];

const pairingOf = (row: Row): StoredPairing => {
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
  ownerUserId: row.ownerUserId,
  linkedAt: row.linkedAt,
  linkExpiresAt: row.linkExpiresAt,
});

const firstStored = (rows: ReadonlyArray<Row>) =>
  Option.map(Option.fromNullishOr(rows[0]), toStored);

// Revoking keeps the room code, so the host can still see which room a display belonged to. It
// ends a link too: a revoked TV starts again as a new, unlinked display.
const changesFor = (next: StoredPairing, now: number): Partial<Row> => {
  if (next._tag === "Paired") return { status: "paired", roomCode: next.roomCode, pairedAt: now };
  if (next._tag === "Revoked")
    return { status: "revoked", ownerUserId: null, linkCode: null, linkExpiresAt: null };
  return { status: statusOf(next) };
};

// A linked TV can move between its host's rooms from either of these.
const FOLLOWING_STATUSES: ReadonlyArray<Status> = ["unpaired", "paired"];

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
      return firstStored(rows);
    });

    const findOpenByCode = Effect.fn("DisplayRepository.findOpenByCode")(function* (code: string) {
      const rows = yield* database.use((db) =>
        db
          .select()
          .from(displayPairing)
          .where(and(eq(displayPairing.code, code), eq(displayPairing.status, "unpaired"))),
      );
      return firstStored(rows);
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
      next: StoredPairing,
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
      // A linked TV waits for its host's next room as long as it likes.
      const stale = and(eq(displayPairing.status, "unpaired"), lte(displayPairing.expiresAt, now));
      const rows = yield* database.use((db) =>
        db
          .select({ id: displayPairing.id, owner: displayPairing.ownerUserId })
          .from(displayPairing)
          .where(stale),
      );
      const unlinked = rows.filter((row) => row.owner === null).map((row) => row.id);
      if (unlinked.length === 0) return;
      yield* database.use((db) =>
        db
          .update(displayPairing)
          .set({ status: "expired" })
          .where(inArray(displayPairing.id, unlinked)),
      );
    });

    const setLinkCode = Effect.fn("DisplayRepository.setLinkCode")(function* (
      id: string,
      code: string,
      expiresAt: number,
    ) {
      yield* database.use((db) =>
        db
          .update(displayPairing)
          .set({ linkCode: code, linkExpiresAt: expiresAt })
          .where(eq(displayPairing.id, id)),
      );
    });

    // Expired link codes stay until the TV asks for another, so the service checks the expiry.
    const findByLinkCode = Effect.fn("DisplayRepository.findByLinkCode")(function* (code: string) {
      const rows = yield* database.use((db) =>
        db.select().from(displayPairing).where(eq(displayPairing.linkCode, code)),
      );
      return firstStored(rows);
    });

    const link = Effect.fn("DisplayRepository.link")(function* (
      id: string,
      ownerUserId: string,
      now: number,
    ) {
      yield* database.use((db) =>
        db
          .update(displayPairing)
          .set({ ownerUserId, linkedAt: now, linkCode: null, linkExpiresAt: null })
          .where(eq(displayPairing.id, id)),
      );
    });

    /** Shows a linked TV's host's room on it; false if the TV is no longer linked or live. */
    const follow = Effect.fn("DisplayRepository.follow")(function* (
      id: string,
      roomCode: string,
      now: number,
    ) {
      const following = and(
        eq(displayPairing.id, id),
        inArray(displayPairing.status, [...FOLLOWING_STATUSES]),
      );
      const rows = yield* database.use((db) =>
        db
          .update(displayPairing)
          .set({ status: "paired", roomCode, pairedAt: now })
          .where(following)
          .returning({ owner: displayPairing.ownerUserId }),
      );
      return rows.some((row) => row.owner !== null);
    });

    const listLinked = Effect.fn("DisplayRepository.listLinked")(function* (ownerUserId: string) {
      const rows = yield* database.use((db) =>
        db
          .select()
          .from(displayPairing)
          .where(
            and(
              eq(displayPairing.ownerUserId, ownerUserId),
              inArray(displayPairing.status, [...FOLLOWING_STATUSES]),
            ),
          ),
      );
      return rows.map(toStored);
    });

    return {
      insert,
      findById,
      findOpenByCode,
      listPaired,
      replace,
      expireOpen,
      setLinkCode,
      findByLinkCode,
      link,
      follow,
      listLinked,
    };
  }),
}) {
  static readonly layer = Layer.effect(DisplayRepository, DisplayRepository.make);
}

/** The room each host opened last: what the TVs linked to them show. */
export class OpenRoomRepository extends Context.Service<OpenRoomRepository>()(
  "OpenRoomRepository",
  {
    make: Effect.gen(function* () {
      const database = yield* Database;

      const record = Effect.fn("OpenRoomRepository.record")(function* (
        userId: string,
        roomCode: string,
        now: number,
      ) {
        yield* database.use((db) =>
          db
            .insert(hostOpenRoom)
            .values({ userId, roomCode, openedAt: now })
            .onConflictDoUpdate({
              target: hostOpenRoom.userId,
              set: { roomCode, openedAt: now },
            }),
        );
      });

      const find = Effect.fn("OpenRoomRepository.find")(function* (userId: string) {
        const rows = yield* database.use((db) =>
          db.select().from(hostOpenRoom).where(eq(hostOpenRoom.userId, userId)),
        );
        return Option.map(Option.fromNullishOr(rows[0]), (row) => row.roomCode);
      });

      // The host has no room open any more: their linked TVs go back to the list.
      const clear = Effect.fn("OpenRoomRepository.clear")(function* (userId: string) {
        yield* database.use((db) => db.delete(hostOpenRoom).where(eq(hostOpenRoom.userId, userId)));
      });

      return { record, find, clear };
    }),
  },
) {
  static readonly layer = Layer.effect(OpenRoomRepository, OpenRoomRepository.make);
}
