import { Effect, Layer } from "effect";
import type { GameNight, Pack } from "@partyround/protocol";
import {
  GameNightRepository,
  GameNightService,
  PackGenerator,
  PackRepository,
  PackService,
  RoomPlanService,
} from "../lib/modules/library";

const ownedBy = (ownerId: string) => (item: { readonly ownerId: string }) =>
  item.ownerId === ownerId;

export const memoryPackRepository = (
  seed: ReadonlyArray<Pack> = [],
  planned: ReadonlySet<string> = new Set(),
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
    isPlanned: (id) => Effect.sync(() => planned.has(id)),
  });
};

export const memoryGameNightRepository = (seed: ReadonlyArray<GameNight> = []) => {
  const nights = new Map(seed.map((night) => [night.id, night]));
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

// The real library services over in-memory repositories; rooms, AI and quota come from fakes.
export const libraryServices = (
  packs = memoryPackRepository(),
  nights = memoryGameNightRepository(),
) => {
  const core = GameNightService.layer.pipe(
    Layer.provideMerge(PackService.layer),
    Layer.provide(packs),
    Layer.provide(nights),
  );
  return Layer.mergeAll(RoomPlanService.layer, PackGenerator.layer).pipe(Layer.provideMerge(core));
};
