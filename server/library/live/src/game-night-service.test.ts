import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { imageServices } from "@partyround/server-images/testing";
import {
  memoryGameNightRepository,
  memoryPackRepository,
} from "./testing/library-fakes";
import { deckPack, fridayNight, quizPack, rolesPack } from "./testing/library-fixtures";
import { otherUser, owner } from "@partyround/server-room-contract/testing";
import { GameNightService, PackService } from "@partyround/server-library-contract";
import { GameNightServiceLive } from "./game-night-service";
import { PackServiceLive } from "./pack-service";

const service = () =>
  GameNightServiceLive.pipe(
    Layer.provide(PackServiceLive),
    Layer.provide(memoryPackRepository([rolesPack, quizPack, deckPack])),
    Layer.provide(memoryGameNightRepository()),
    Layer.provide(imageServices()),
  );

const { id: _id, ownerId: _owner, createdAt: _c, updatedAt: _u, ...draft } = fridayNight;

describe("GameNightService", () => {
  it.effect("plans a night of the owner's packs in order", () =>
    Effect.gen(function* () {
      const nights = yield* GameNightService;
      const night = yield* nights.create(owner.id, draft);
      expect(night.rounds.map((round) => round.gameId)).toEqual(["quiz", "signal", "who-am-i"]);
      expect(yield* nights.get(owner.id, night.id)).toEqual(night);
      expect(yield* nights.list(owner.id)).toHaveLength(1);
    }).pipe(Effect.provide(service())),
  );

  it.effect("names the round whose pack is missing or made for another game", () =>
    Effect.gen(function* () {
      const nights = yield* GameNightService;
      const missing = { ...draft, rounds: [{ gameId: "quiz", packId: "nope" }] } as const;
      const noPack = yield* Effect.flip(nights.create(owner.id, missing));
      expect(noPack).toMatchObject({
        _tag: "LibraryRejectedError",
        message: "Round 1: pack not found",
      });
      const wrong = { ...draft, rounds: [{ gameId: "signal", packId: quizPack.id }] } as const;
      const mismatch = yield* Effect.flip(nights.create(owner.id, wrong));
      expect(mismatch.message).toContain("is a quiz pack, not signal");
    }).pipe(Effect.provide(service())),
  );

  it.effect("keeps other users out of a night and its packs", () =>
    Effect.gen(function* () {
      const nights = yield* GameNightService;
      const night = yield* nights.create(owner.id, draft);
      expect((yield* Effect.flip(nights.get(otherUser.id, night.id)))._tag).toBe(
        "GameNightNotFoundError",
      );
      const borrowed = yield* Effect.flip(nights.create(otherUser.id, draft));
      expect(borrowed._tag).toBe("LibraryRejectedError");
      expect((yield* Effect.flip(nights.remove(otherUser.id, night.id)))._tag).toBe(
        "GameNightNotFoundError",
      );
    }).pipe(Effect.provide(service())),
  );

  it.effect("reorders rounds on update", () =>
    Effect.gen(function* () {
      const nights = yield* GameNightService;
      const night = yield* nights.create(owner.id, draft);
      const reordered = { ...draft, rounds: [...draft.rounds].reverse() };
      const updated = yield* nights.update(owner.id, night.id, reordered);
      expect(updated.rounds.map((round) => round.gameId)).toEqual(["who-am-i", "signal", "quiz"]);
      expect(updated.createdAt).toBe(night.createdAt);
    }).pipe(Effect.provide(service())),
  );
});
