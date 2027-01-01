import { Clock, Effect, Layer, Schema } from "effect";
import {
  LibraryRejectedError,
  PackInUseError,
  PackNotFoundError,
  PackService,
} from "@partyround/server-library-contract";
import { Pack, type CreatePackPayload, type PackDraft } from "@partyround/protocol-library";
import { imageIdsIn } from "@partyround/game-sdk";
import { builtInPacks, contentFor, isBuiltInPackId } from "@partyround/games";
import type { GameModeId } from "@partyround/schema";
import { QuestionIndex } from "@partyround/server-ai-contract";
import { ImageStore } from "@partyround/server-images-contract";
import { PackRepository } from "./pack-repository";

const TITLE_MAX_LENGTH = 80;
// Built-in packs belong to no account; this stands in for the owner field every pack has.
const BUILT_IN_OWNER = "partyround";
const BUILT_IN_DATE = 0;
const COPY_SUFFIX = " (copy)";

const copyTitle = (title: string) =>
  `${title.slice(0, TITLE_MAX_LENGTH - COPY_SUFFIX.length)}${COPY_SUFFIX}`;

// Re-checks the assembled pack, so a draft and its stored fields always agree on the game.
const assemble = (fields: unknown) =>
  Schema.decodeUnknownEffect(Pack)(fields).pipe(
    Effect.mapError((error) => new LibraryRejectedError({ message: error.message })),
  );

export const PackServiceLive = Layer.effect(
  PackService,
  Effect.gen(function* () {
    const repository = yield* PackRepository;
    const images = yield* ImageStore;
    const questionIndex = yield* QuestionIndex;

    // A saved pack's questions are the owner's: the AI generators stay off them from now on.
    const remember = (pack: Pack) =>
      questionIndex.record(
        { ownerId: pack.ownerId },
        contentFor(pack.gameId).questionsOf(pack.content),
        "pack",
      );

    // The packs the games ship with, checked once as stored packs; a broken one is a bug.
    const shipped = yield* Effect.forEach(builtInPacks, (pack) =>
      assemble({
        ...pack,
        ownerId: BUILT_IN_OWNER,
        source: "built-in",
        createdAt: BUILT_IN_DATE,
        updatedAt: BUILT_IN_DATE,
      }),
    ).pipe(Effect.orDie);

    const shippedFor = (gameId: GameModeId | undefined) =>
      shipped.filter((pack) => gameId === undefined || pack.gameId === gameId);

    const refuseBuiltIn = (id: string) =>
      isBuiltInPackId(id)
        ? Effect.fail(
            new LibraryRejectedError({
              message: "A built-in pack can't be changed; duplicate it to make your own",
            }),
          )
        : Effect.void;

    // A pack names only pictures its owner stored, so nobody plays with another user's ids.
    const checkPictures = (ownerId: string, content: unknown) =>
      images.requireOwned(ownerId, imageIdsIn(content)).pipe(
        Effect.catchTag("ImageNotFoundError", ({ id }) => {
          const message = `No picture "${id}" in this account; upload it first`;
          return Effect.fail(new LibraryRejectedError({ message }));
        }),
      );

    const get = Effect.fn("PackService.get")(function* (ownerId: string, id: string) {
      const builtIn = shipped.find((pack) => pack.id === id);
      if (builtIn !== undefined) return builtIn;
      const pack = yield* repository.findOwned(id, ownerId);
      if (pack === undefined) return yield* new PackNotFoundError({ id });
      return pack;
    });

    const list = Effect.fn("PackService.list")(function* (
      ownerId: string,
      gameId: GameModeId | undefined,
    ) {
      const owned = yield* repository.listOwned(ownerId, gameId);
      return [...owned, ...shippedFor(gameId)];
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
      const stored = yield* repository.insert(pack);
      yield* remember(stored);
      return stored;
    });

    const update = Effect.fn("PackService.update")(function* (
      ownerId: string,
      id: string,
      draft: PackDraft,
    ) {
      yield* refuseBuiltIn(id);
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
      yield* remember(stored);
      return stored;
    });

    // A pack a game night plays cannot vanish from under it. A built-in pack is in no account's
    // library, so there is nothing of the caller's to delete.
    const remove = Effect.fn("PackService.remove")(function* (ownerId: string, id: string) {
      if (isBuiltInPackId(id)) return yield* new PackNotFoundError({ id });
      yield* get(ownerId, id);
      if (yield* repository.isPlanned(id)) return yield* new PackInUseError({ id });
      yield* repository.remove(id, ownerId);
    });

    const duplicate = Effect.fn("PackService.duplicate")(function* (ownerId: string, id: string) {
      const original = yield* get(ownerId, id);
      const now = yield* Clock.currentTimeMillis;
      // A built-in pack becomes the account's own under its name; nothing else bears it there.
      const builtIn = original.source === "built-in";
      const copy = {
        ...original,
        id: crypto.randomUUID(),
        ownerId,
        title: builtIn ? original.title : copyTitle(original.title),
        source: builtIn ? "manual" : original.source,
        createdAt: now,
        updatedAt: now,
      } satisfies Pack;
      return yield* repository.insert(copy);
    });

    return PackService.of({ get, list, create, update, remove, duplicate });
  }),
);
