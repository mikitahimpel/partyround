import { Effect, Layer } from "effect";
import { recordingQuestionIndex } from "@partyround/server-ai-contract/testing";
import type { GameNight, Pack } from "@partyround/protocol-library";
import { GameNightRepository } from "../game-night-repository";
import { GameNightServiceLive } from "../game-night-service";
import { PackGenerator } from "../pack-generator";
import { PackPicturesLive } from "../pack-pictures";
import { PackRepository } from "../pack-repository";
import { PackServiceLive } from "../pack-service";
import { RoomPlanServiceLive } from "../room-plan-service";

const ownedBy = (ownerId: string) => (item: { readonly ownerId: string }) =>
  item.ownerId === ownerId;

export const memoryPackRepository = (
  seed: ReadonlyArray<Pack> = [],
  isPlanned: (id: string) => boolean = () => false,
) => {
  const packs = new Map(seed.map((pack) => [pack.id, pack]));
  const owned = (id: string, ownerId: string) => {
    const pack = packs.get(id);
    return pack !== undefined && pack.ownerId === ownerId ? pack : undefined;
  };
  return Layer.succeed(PackRepository, {
    insert: (pack) => Effect.sync(() => (packs.set(pack.id, pack), pack)),
    findOwned: (id, ownerId) => Effect.sync(() => owned(id, ownerId)),
    listOwned: (ownerId, gameId) =>
      Effect.sync(() =>
        [...packs.values()]
          .filter(ownedBy(ownerId))
          .filter((pack) => gameId === undefined || pack.gameId === gameId),
      ),
    replace: (pack) =>
      Effect.sync(() => {
        if (owned(pack.id, pack.ownerId) === undefined) return undefined;
        packs.set(pack.id, pack);
        return pack;
      }),
    remove: (id, ownerId) =>
      Effect.sync(() => owned(id, ownerId) !== undefined && packs.delete(id)),
    isPlanned: (id) => Effect.sync(() => isPlanned(id)),
  });
};

export const memoryGameNightRepository = (
  seed: ReadonlyArray<GameNight> = [],
  nights = new Map(seed.map((night) => [night.id, night])),
) => {
  const owned = (id: string, ownerId: string) => {
    const night = nights.get(id);
    return night !== undefined && night.ownerId === ownerId ? night : undefined;
  };
  return Layer.succeed(GameNightRepository, {
    insert: (night) => Effect.sync(() => (nights.set(night.id, night), night)),
    findOwned: (id, ownerId) => Effect.sync(() => owned(id, ownerId)),
    listOwned: (ownerId) => Effect.sync(() => [...nights.values()].filter(ownedBy(ownerId))),
    replace: (night) =>
      Effect.sync(() => {
        if (owned(night.id, night.ownerId) === undefined) return undefined;
        nights.set(night.id, night);
        return night;
      }),
    remove: (id, ownerId) =>
      Effect.sync(() => owned(id, ownerId) !== undefined && nights.delete(id)),
  });
};

const plannedIn = (nights: ReadonlyMap<string, GameNight>) => (packId: string) =>
  [...nights.values()].some((night) => night.rounds.some((round) => round.packId === packId));

// The real library services over in-memory repositories that share one store, so a pack a night
// plays is known as planned; rooms, AI, quota and the question index come from fakes.
export const libraryServices = (
  packs: ReadonlyArray<Pack> = [],
  nights: ReadonlyArray<GameNight> = [],
  questionIndex = recordingQuestionIndex().layer,
) => {
  const nightStore = new Map(nights.map((night) => [night.id, night]));
  const core = GameNightServiceLive.pipe(
    Layer.provideMerge(PackServiceLive),
    Layer.provide(memoryPackRepository(packs, plannedIn(nightStore))),
    Layer.provide(memoryGameNightRepository([], nightStore)),
  );
  return Layer.mergeAll(RoomPlanServiceLive, PackGenerator.layer, PackPicturesLive).pipe(
    Layer.provideMerge(core),
    Layer.provideMerge(questionIndex),
  );
};
