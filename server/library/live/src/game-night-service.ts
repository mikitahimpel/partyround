import { Clock, Context, Effect, Layer } from "effect";
import type { GameNight, GameNightDraft, NightRound } from "@partyround/protocol";
import { GameNightRepository } from "./game-night-repository";
import { GameNightNotFoundError, LibraryRejectedError } from "./library-errors";
import { PackService } from "./pack-service";

export class GameNightService extends Context.Service<GameNightService>()("GameNightService", {
  make: Effect.gen(function* () {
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
      yield* checkRounds(ownerId, draft);
      const now = yield* Clock.currentTimeMillis;
      const night: GameNight = {
        ...draft,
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
      yield* checkRounds(ownerId, draft);
      const now = yield* Clock.currentTimeMillis;
      const next: GameNight = {
        ...draft,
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

    return { get, list, create, update, remove };
  }),
}) {
  static readonly layer = Layer.effect(GameNightService, GameNightService.make);
}
