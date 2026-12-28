import { Clock, Context, Effect, Layer, Schema } from "effect";
import { Pack, type CreatePackPayload, type PackDraft } from "@partyround/protocol";
import { imageIdsIn } from "@partyround/game-core";
import type { GameModeId } from "@partyround/schema";
import { ImageStore } from "../image";
import { LibraryRejectedError, PackInUseError, PackNotFoundError } from "./library-errors";
import { PackRepository } from "./pack-repository";

const TITLE_MAX_LENGTH = 80;
const COPY_SUFFIX = " (copy)";

const copyTitle = (title: string) =>
  `${title.slice(0, TITLE_MAX_LENGTH - COPY_SUFFIX.length)}${COPY_SUFFIX}`;

// Re-checks the assembled pack, so a draft and its stored fields always agree on the game.
const assemble = (fields: unknown) =>
  Schema.decodeUnknownEffect(Pack)(fields).pipe(
    Effect.mapError((error) => new LibraryRejectedError({ message: error.message })),
  );

export class PackService extends Context.Service<PackService>()("PackService", {
  make: Effect.gen(function* () {
    const repository = yield* PackRepository;
    const images = yield* ImageStore;

    // A pack names only pictures its owner stored, so nobody plays with another user's ids.
    const checkPictures = (ownerId: string, content: unknown) =>
      images.requireOwned(ownerId, imageIdsIn(content)).pipe(
        Effect.catchTag("ImageNotFoundError", ({ id }) => {
          const message = `No picture "${id}" in this account; upload it first`;
          return Effect.fail(new LibraryRejectedError({ message }));
        }),
      );

    const get = Effect.fn("PackService.get")(function* (ownerId: string, id: string) {
      const pack = yield* repository.findOwned(id, ownerId);
      if (pack === undefined) return yield* new PackNotFoundError({ id });
      return pack;
    });

    const list = Effect.fn("PackService.list")(function* (
      ownerId: string,
      gameId: GameModeId | undefined,
    ) {
      return yield* repository.listOwned(ownerId, gameId);
    });

    const create = Effect.fn("PackService.create")(function* (
      ownerId: string,
      payload: CreatePackPayload,
    ) {
      const now = yield* Clock.currentTimeMillis;
      const { source = "manual", ...draft } = payload;
      const fields = { ...draft, id: crypto.randomUUID(), ownerId, source };
      const pack = yield* assemble({ ...fields, createdAt: now, updatedAt: now });
      yield* checkPictures(ownerId, pack.content);
      return yield* repository.insert(pack);
    });

    const update = Effect.fn("PackService.update")(function* (
      ownerId: string,
      id: string,
      draft: PackDraft,
    ) {
      const current = yield* get(ownerId, id);
      if (current.gameId !== draft.gameId) {
        return yield* new LibraryRejectedError({
          message: "A pack keeps the game it was made for",
        });
      }
      const now = yield* Clock.currentTimeMillis;
      const { id: _id, ownerId: _owner, source, createdAt } = current;
      const next = yield* assemble({ ...draft, id, ownerId, source, createdAt, updatedAt: now });
      yield* checkPictures(ownerId, next.content);
      const stored = yield* repository.replace(next);
      if (stored === undefined) return yield* new PackNotFoundError({ id });
      return stored;
    });

    // A pack a game night plays cannot vanish from under it.
    const remove = Effect.fn("PackService.remove")(function* (ownerId: string, id: string) {
      yield* get(ownerId, id);
      if (yield* repository.isPlanned(id)) return yield* new PackInUseError({ id });
      yield* repository.remove(id, ownerId);
    });

    const duplicate = Effect.fn("PackService.duplicate")(function* (ownerId: string, id: string) {
      const original = yield* get(ownerId, id);
      const now = yield* Clock.currentTimeMillis;
      const copy = {
        ...original,
        id: crypto.randomUUID(),
        title: copyTitle(original.title),
        createdAt: now,
        updatedAt: now,
      };
      return yield* repository.insert(copy);
    });

    return { get, list, create, update, remove, duplicate };
  }),
}) {
  static readonly layer = Layer.effect(PackService, PackService.make);
}
