import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import {
  Database,
  gameNightRounds,
  gameNights,
  packs,
  user,
  type SqliteDatabase,
} from "@partyround/server-db";
import { memoryDatabase } from "@partyround/server-db/testing";
import { owner } from "@partyround/server-room-contract/testing";
import { GameNightRepository } from "./game-night-repository";
import { PackRepository } from "./pack-repository";
import { fridayNight, quizPack } from "./testing/library-fixtures";

// A game the app used to offer; its rows outlive it in the database.
const RETIRED_GAME = "signal";
const AT = 1_000;

const retiredPack = {
  id: "pack-retired",
  ownerId: owner.id,
  gameId: RETIRED_GAME,
  title: "Kitchen deck",
  language: "en",
  content: { deck: { id: "kitchen" } },
  source: "manual",
  createdAt: AT,
  updatedAt: AT,
};

const retiredNight = { id: "night-retired", ownerId: owner.id, title: "Old night" };

const useDatabase = <A>(run: (db: SqliteDatabase) => PromiseLike<A>) =>
  Effect.gen(function* () {
    const database = yield* Database;
    return yield* database.use(run);
  });

const storeOwner = useDatabase(async (db) => {
  const now = new Date(AT);
  await db.insert(user).values({ id: owner.id, name: "Owner", createdAt: now, updatedAt: now });
});

const storeRetiredRows = useDatabase(async (db) => {
  await db.insert(packs).values(retiredPack);
  await db.insert(gameNights).values({ ...retiredNight, createdAt: AT, updatedAt: AT });
  await db.insert(gameNightRounds).values({
    gameNightId: retiredNight.id,
    position: 0,
    gameId: RETIRED_GAME,
    packId: retiredPack.id,
  });
});

const countRows = useDatabase(async (db) => ({
  packs: (await db.select().from(packs)).length,
  nights: (await db.select().from(gameNights)).length,
}));

// Each test gets its own database.
const repositories = () =>
  Layer.mergeAll(PackRepository.layer, GameNightRepository.layer).pipe(
    Layer.provideMerge(memoryDatabase()),
  );

describe("packs and nights of a retired game", () => {
  it.effect("stay in the database but read as missing, so the rest still lists", () =>
    Effect.gen(function* () {
      const packRepository = yield* PackRepository;
      const nightRepository = yield* GameNightRepository;
      yield* storeOwner;
      yield* packRepository.insert(quizPack);
      yield* storeRetiredRows;

      const listed = yield* packRepository.listOwned(owner.id, undefined);
      expect(listed.map((pack) => pack.id)).toEqual([quizPack.id]);
      expect(yield* packRepository.findOwned(retiredPack.id, owner.id)).toBeUndefined();
      expect(yield* packRepository.remove(retiredPack.id, owner.id)).toBe(false);

      expect(yield* nightRepository.listOwned(owner.id)).toEqual([]);
      expect(yield* nightRepository.findOwned(retiredNight.id, owner.id)).toBeUndefined();

      expect(yield* countRows).toEqual({ packs: 2, nights: 1 });
    }).pipe(Effect.provide(repositories())),
  );

  it.effect("keeps listing nights of games still offered", () =>
    Effect.gen(function* () {
      const nightRepository = yield* GameNightRepository;
      yield* storeOwner;
      yield* storeRetiredRows;
      const night = { ...fridayNight, rounds: [{ gameId: "quiz", packId: quizPack.id }] } as const;
      yield* (yield* PackRepository).insert(quizPack);
      yield* nightRepository.insert(night);
      const listed = yield* nightRepository.listOwned(owner.id);
      expect(listed.map((stored) => stored.id)).toEqual([fridayNight.id]);
    }).pipe(Effect.provide(repositories())),
  );
});
