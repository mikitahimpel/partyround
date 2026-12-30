import { Clock, Effect, Layer } from "effect";
import {
  GameNightNotFoundError,
  GameNightService,
  LibraryRejectedError,
  PackService,
} from "@partyround/server-library-contract";
import type { GameNight, GameNightDraft, NightRound } from "@partyround/protocol-library";
import { isBuiltInPackId } from "@partyround/games";
import { GameNightRepository } from "./game-night-repository";

export const GameNightServiceLive = Layer.effect(
  GameNightService,
  Effect.gen(function* () {
    const repository = yield* GameNightRepository;
    const packs = yield* PackService;

    // Every round names one of the owner's packs, made for the round's game.
    const checkRound = Effect.fn("GameNightService.checkRound")(function* (
      ownerId: string,
      round: NightRound,
      index: number,
    ) {
      const where = `Round ${index + 1}`;
      const pack = yield* packs
        .get(ownerId, round.packId)
        .pipe(
          Effect.catchTag("PackNotFoundError", () =>
            Effect.fail(new LibraryRejectedError({ message: `${where}: pack not found` })),
          ),
        );
      if (pack.gameId === round.gameId) return;
      const message = `${where}: "${pack.title}" is a ${pack.gameId} pack, not ${round.gameId}`;
      return yield* new LibraryRejectedError({ message });
    });

    const checkRounds = (ownerId: string, draft: GameNightDraft) =>
      Effect.forEach(draft.rounds, (round, index) => checkRound(ownerId, round, index), {
        discard: true,
      });

    // A night keeps its packs, so a built-in pack it plays is copied into the owner's library
    // and the round names the copy.
    const ownRound = (ownerId: string, round: NightRound) =>
      isBuiltInPackId(round.packId)
        ? packs.duplicate(ownerId, round.packId).pipe(
            Effect.map((copy): NightRound => ({ ...round, packId: copy.id })),
            Effect.catchTag("PackNotFoundError", ({ id }) =>
              Effect.fail(new LibraryRejectedError({ message: `Pack "${id}" not found` })),
            ),
          )
        : Effect.succeed(round);

    const ownRounds = Effect.fn("GameNightService.ownRounds")(function* (
      ownerId: string,
      draft: GameNightDraft,
    ) {
      yield* checkRounds(ownerId, draft);
      const rounds = yield* Effect.forEach(draft.rounds, (round) => ownRound(ownerId, round));
      return { ...draft, rounds };
    });

    const get = Effect.fn("GameNightService.get")(function* (ownerId: string, id: string) {
      const night = yield* repository.findOwned(id, ownerId);
      if (night === undefined) return yield* new GameNightNotFoundError({ id });
      return night;
    });

    const list = Effect.fn("GameNightService.list")(function* (ownerId: string) {
      return yield* repository.listOwned(ownerId);
    });

    const create = Effect.fn("GameNightService.create")(function* (
      ownerId: string,
      draft: GameNightDraft,
    ) {
      const owned = yield* ownRounds(ownerId, draft);
      const now = yield* Clock.currentTimeMillis;
      const night: GameNight = {
        ...owned,
        id: crypto.randomUUID(),
        ownerId,
        createdAt: now,
        updatedAt: now,
      };
      return yield* repository.insert(night);
    });

    const update = Effect.fn("GameNightService.update")(function* (
      ownerId: string,
      id: string,
      draft: GameNightDraft,
    ) {
      const current = yield* get(ownerId, id);
      const owned = yield* ownRounds(ownerId, draft);
      const now = yield* Clock.currentTimeMillis;
      const next: GameNight = {
        ...owned,
        id,
        ownerId,
        createdAt: current.createdAt,
        updatedAt: now,
      };
      const stored = yield* repository.replace(next);
      if (stored === undefined) return yield* new GameNightNotFoundError({ id });
      return stored;
    });

    const remove = Effect.fn("GameNightService.remove")(function* (ownerId: string, id: string) {
      const removed = yield* repository.remove(id, ownerId);
      if (!removed) return yield* new GameNightNotFoundError({ id });
    });

    return GameNightService.of({ get, list, create, update, remove });
  }),
);
