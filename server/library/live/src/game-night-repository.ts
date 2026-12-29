import { Context, Effect, Layer, Schema } from "effect";
import { and, eq, inArray } from "drizzle-orm";
import { Database, gameNightRounds, gameNights, type DatabaseError } from "@partyround/server-db";
import { GameNight } from "@partyround/protocol-library";
import { GameModeId } from "@partyround/schema";
import { StoredItemCorruptError } from "@partyround/server-library-contract";

type NightRow = typeof gameNights.$inferSelect;
type RoundRow = typeof gameNightRounds.$inferSelect;
type Failure = DatabaseError | StoredItemCorruptError;

const corrupt = (error: unknown) => new StoredItemCorruptError({ message: String(error) });

const withoutNull = <A>(value: A | null) => (value === null ? undefined : value);

const isOfferedGame = Schema.is(GameModeId);

// A night with a round of a game the app no longer offers stays in the table untouched and reads
// as missing: dropping only that round would rewrite the night on its next save.
const playsOnlyOfferedGames = (night: NightRow, rounds: ReadonlyArray<RoundRow>) =>
  rounds
    .filter((round) => round.gameNightId === night.id)
    .every((round) => isOfferedGame(round.gameId));

const toRound = (row: RoundRow) => ({
  gameId: row.gameId,
  packId: row.packId,
  ...(row.settings === null ? {} : { settings: row.settings }),
});

const toNight = (row: NightRow, rounds: ReadonlyArray<RoundRow>) => ({
  id: row.id,
  ownerId: row.ownerId,
  title: row.title,
  scheduledFor: withoutNull(row.scheduledFor),
  notes: withoutNull(row.notes),
  rounds: rounds
    .filter((round) => round.gameNightId === row.id)
    .toSorted((a, b) => a.position - b.position)
    .map(toRound),
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const decodeNight = (row: NightRow, rounds: ReadonlyArray<RoundRow>) =>
  Schema.decodeUnknownEffect(GameNight)(toNight(row, rounds)).pipe(Effect.mapError(corrupt));

const ownedBy = (id: string, ownerId: string) =>
  and(eq(gameNights.id, id), eq(gameNights.ownerId, ownerId));

type GameNightRepositoryShape = {
  readonly insert: (night: GameNight) => Effect.Effect<GameNight, Failure>;
  readonly findOwned: (
    id: string,
    ownerId: string,
  ) => Effect.Effect<GameNight | undefined, Failure>;
  readonly listOwned: (ownerId: string) => Effect.Effect<ReadonlyArray<GameNight>, Failure>;
  readonly replace: (night: GameNight) => Effect.Effect<GameNight | undefined, Failure>;
  readonly remove: (id: string, ownerId: string) => Effect.Effect<boolean, Failure>;
};

export class GameNightRepository extends Context.Service<
  GameNightRepository,
  GameNightRepositoryShape
>()("GameNightRepository") {
  static readonly layer = Layer.effect(
    GameNightRepository,
    Effect.gen(function* () {
      const database = yield* Database;

      const encode = (night: GameNight) =>
        Schema.encodeEffect(GameNight)(night).pipe(Effect.mapError(corrupt));

      const roundRows = (night: typeof GameNight.Encoded) =>
        night.rounds.map((round, position) => ({
          gameNightId: night.id,
          position,
          gameId: round.gameId,
          packId: round.packId,
          settings: round.settings ?? null,
        }));

      const nightRow = (night: typeof GameNight.Encoded) => ({
        id: night.id,
        ownerId: night.ownerId,
        title: night.title,
        scheduledFor: night.scheduledFor ?? null,
        notes: night.notes ?? null,
        createdAt: night.createdAt,
        updatedAt: night.updatedAt,
      });

      const roundsOf = (ids: ReadonlyArray<string>) =>
        ids.length === 0
          ? Effect.succeed<ReadonlyArray<RoundRow>>([])
          : database.use((db) =>
              db
                .select()
                .from(gameNightRounds)
                .where(inArray(gameNightRounds.gameNightId, [...ids])),
            );

      const readBack = Effect.fn("GameNightRepository.readBack")(function* (
        rows: ReadonlyArray<NightRow>,
      ) {
        const rounds = yield* roundsOf(rows.map((row) => row.id));
        const offered = rows.filter((row) => playsOnlyOfferedGames(row, rounds));
        return yield* Effect.forEach(offered, (row) => decodeNight(row, rounds));
      });

      const writeRounds = (night: typeof GameNight.Encoded) =>
        database.use(async (db) => {
          await db.delete(gameNightRounds).where(eq(gameNightRounds.gameNightId, night.id));
          await db.insert(gameNightRounds).values(roundRows(night));
        });

      const insert = Effect.fn("GameNightRepository.insert")(function* (night: GameNight) {
        const encoded = yield* encode(night);
        const rows = yield* database.use((db) =>
          db.insert(gameNights).values(nightRow(encoded)).returning(),
        );
        yield* writeRounds(encoded);
        const [stored] = yield* readBack(rows);
        return stored!;
      });

      const findOwned = Effect.fn("GameNightRepository.findOwned")(function* (
        id: string,
        ownerId: string,
      ) {
        const rows = yield* database.use((db) =>
          db.select().from(gameNights).where(ownedBy(id, ownerId)),
        );
        const [first] = yield* readBack(rows);
        return first;
      });

      const listOwned = Effect.fn("GameNightRepository.listOwned")(function* (ownerId: string) {
        const rows = yield* database.use((db) =>
          db.select().from(gameNights).where(eq(gameNights.ownerId, ownerId)),
        );
        return yield* readBack(rows.toSorted((a, b) => b.updatedAt - a.updatedAt));
      });

      const replace = Effect.fn("GameNightRepository.replace")(function* (night: GameNight) {
        const encoded = yield* encode(night);
        const { id, ownerId, createdAt: _createdAt, ...changes } = nightRow(encoded);
        const rows = yield* database.use((db) =>
          db.update(gameNights).set(changes).where(ownedBy(id, ownerId)).returning(),
        );
        if (rows.length === 0) return undefined;
        yield* writeRounds(encoded);
        const [stored] = yield* readBack(rows);
        return stored;
      });

      const remove = Effect.fn("GameNightRepository.remove")(function* (
        id: string,
        ownerId: string,
      ) {
        const rows = yield* database.use((db) =>
          db.delete(gameNights).where(ownedBy(id, ownerId)).returning({ id: gameNights.id }),
        );
        return rows.length > 0;
      });

      return GameNightRepository.of({ insert, findOwned, listOwned, replace, remove });
    }),
  );
}
