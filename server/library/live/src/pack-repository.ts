import { Context, Effect, Layer, Schema } from "effect";
import { and, eq, inArray } from "drizzle-orm";
import { Database, gameNightRounds, packs, type DatabaseError } from "@partyround/server-db";
import { Pack } from "@partyround/protocol-library";
import { GameModeId } from "@partyround/schema";
import { StoredItemCorruptError } from "@partyround/server-library-contract";

type Row = typeof packs.$inferSelect;
type Failure = DatabaseError | StoredItemCorruptError;

const corrupt = (error: unknown) => new StoredItemCorruptError({ message: String(error) });

const decodeRow = (row: Row) =>
  Schema.decodeUnknownEffect(Pack)(row).pipe(Effect.mapError(corrupt));

const encodePack = (pack: Pack) => Schema.encodeEffect(Pack)(pack).pipe(Effect.mapError(corrupt));

// Packs of a game the app no longer offers stay in the table untouched, and read as missing.
const ofPlayableGame = inArray(packs.gameId, [...GameModeId.literals]);

const ownedBy = (id: string, ownerId: string) =>
  and(eq(packs.id, id), eq(packs.ownerId, ownerId), ofPlayableGame);

type PackRepositoryShape = {
  readonly insert: (pack: Pack) => Effect.Effect<Pack, Failure>;
  readonly findOwned: (id: string, ownerId: string) => Effect.Effect<Pack | undefined, Failure>;
  readonly listOwned: (
    ownerId: string,
    gameId: GameModeId | undefined,
  ) => Effect.Effect<ReadonlyArray<Pack>, Failure>;
  readonly replace: (pack: Pack) => Effect.Effect<Pack | undefined, Failure>;
  readonly remove: (id: string, ownerId: string) => Effect.Effect<boolean, Failure>;
  readonly isPlanned: (id: string) => Effect.Effect<boolean, Failure>;
};

export class PackRepository extends Context.Service<PackRepository, PackRepositoryShape>()(
  "PackRepository",
) {
  static readonly layer = Layer.effect(
    PackRepository,
    Effect.gen(function* () {
      const database = yield* Database;

      const decodeRows = (rows: ReadonlyArray<Row>) => Effect.forEach(rows, decodeRow);

      const insert = Effect.fn("PackRepository.insert")(function* (pack: Pack) {
        const values = yield* encodePack(pack);
        const rows = yield* database.use((db) => db.insert(packs).values(values).returning());
        return yield* decodeRow(rows[0]!);
      });

      const findOwned = Effect.fn("PackRepository.findOwned")(function* (
        id: string,
        ownerId: string,
      ) {
        const rows = yield* database.use((db) =>
          db.select().from(packs).where(ownedBy(id, ownerId)),
        );
        const [first] = yield* decodeRows(rows);
        return first;
      });

      const listOwned = Effect.fn("PackRepository.listOwned")(function* (
        ownerId: string,
        gameId: GameModeId | undefined,
      ) {
        const filter =
          gameId === undefined
            ? and(eq(packs.ownerId, ownerId), ofPlayableGame)
            : and(eq(packs.ownerId, ownerId), eq(packs.gameId, gameId));
        const rows = yield* database.use((db) => db.select().from(packs).where(filter));
        return yield* decodeRows(rows.toSorted((a, b) => b.updatedAt - a.updatedAt));
      });

      const replace = Effect.fn("PackRepository.replace")(function* (pack: Pack) {
        const { id, ownerId, createdAt: _createdAt, ...changes } = yield* encodePack(pack);
        const rows = yield* database.use((db) =>
          db.update(packs).set(changes).where(ownedBy(id, ownerId)).returning(),
        );
        const [first] = yield* decodeRows(rows);
        return first;
      });

      const remove = Effect.fn("PackRepository.remove")(function* (id: string, ownerId: string) {
        const rows = yield* database.use((db) =>
          db.delete(packs).where(ownedBy(id, ownerId)).returning({ id: packs.id }),
        );
        return rows.length > 0;
      });

      const isPlanned = Effect.fn("PackRepository.isPlanned")(function* (id: string) {
        const rows = yield* database.use((db) =>
          db
            .select({ packId: gameNightRounds.packId })
            .from(gameNightRounds)
            .where(eq(gameNightRounds.packId, id))
            .limit(1),
        );
        return rows.length > 0;
      });

      return PackRepository.of({ insert, findOwned, listOwned, replace, remove, isPlanned });
    }),
  );
}
