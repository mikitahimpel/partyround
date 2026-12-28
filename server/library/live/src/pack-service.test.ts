import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { ImageStore } from "@partyround/server-images-contract";
import { imageServices, pngSample } from "@partyround/server-images/testing";
import { memoryPackRepository } from "./testing/library-fakes";
import { quizPack, rolesPack } from "./testing/library-fixtures";
import { otherUser, owner } from "@partyround/server-room-contract/testing";
import { PackService } from "@partyround/server-library-contract";
import { PackServiceLive } from "./pack-service";

const service = (planned: ReadonlySet<string> = new Set()) =>
  PackServiceLive.pipe(
    Layer.provideMerge(imageServices()),
    Layer.provide(memoryPackRepository([rolesPack, quizPack], (id) => planned.has(id))),
  );

const draft = {
  gameId: "who-am-i",
  title: "Villains",
  language: "en",
  content: { roles: [{ name: "Joker" }, { name: "Bane" }] },
} as const;

describe("PackService", () => {
  it.effect("creates a manual pack unless told its source", () =>
    Effect.gen(function* () {
      const packs = yield* PackService;
      const manual = yield* packs.create(owner.id, draft);
      const fromMcp = yield* packs.create(owner.id, { ...draft, source: "mcp" });
      expect(manual).toMatchObject({ ownerId: owner.id, source: "manual", title: "Villains" });
      expect(fromMcp.source).toBe("mcp");
      expect(yield* packs.list(owner.id, "who-am-i")).toHaveLength(3);
      expect(yield* packs.list(owner.id, "quiz")).toHaveLength(1);
    }).pipe(Effect.provide(service())),
  );

  it.effect("hides another user's packs as missing", () =>
    Effect.gen(function* () {
      const packs = yield* PackService;
      const missing = yield* Effect.flip(packs.get(otherUser.id, rolesPack.id));
      expect(missing._tag).toBe("PackNotFoundError");
      expect(yield* packs.list(otherUser.id, undefined)).toEqual([]);
      const update = yield* Effect.flip(packs.update(otherUser.id, rolesPack.id, draft));
      expect(update._tag).toBe("PackNotFoundError");
    }).pipe(Effect.provide(service())),
  );

  it.effect("keeps a pack's game when it is edited", () =>
    Effect.gen(function* () {
      const packs = yield* PackService;
      const edited = yield* packs.update(owner.id, rolesPack.id, draft);
      expect(edited).toMatchObject({ id: rolesPack.id, title: "Villains", createdAt: 1_000 });
      const quizDraft = { ...draft, gameId: "quiz", content: quizPack.content } as const;
      const moved = yield* Effect.flip(packs.update(owner.id, rolesPack.id, quizDraft as never));
      expect(moved._tag).toBe("LibraryRejectedError");
    }).pipe(Effect.provide(service())),
  );

  it.effect("duplicates under a new id and a copy title", () =>
    Effect.gen(function* () {
      const packs = yield* PackService;
      const copy = yield* packs.duplicate(owner.id, rolesPack.id);
      expect(copy.id).not.toBe(rolesPack.id);
      expect(copy.title).toBe("Heroes (copy)");
      expect(copy.content).toEqual(rolesPack.content);
    }).pipe(Effect.provide(service())),
  );

  it.effect("refuses to delete a pack a game night plays", () =>
    Effect.gen(function* () {
      const packs = yield* PackService;
      const refused = yield* Effect.flip(packs.remove(owner.id, rolesPack.id));
      expect(refused._tag).toBe("PackInUseError");
      yield* packs.remove(owner.id, quizPack.id);
      expect(yield* packs.list(owner.id, "quiz")).toEqual([]);
    }).pipe(Effect.provide(service(new Set([rolesPack.id])))),
  );

  it.effect("keeps pictures a pack names to ones its owner stored", () =>
    Effect.gen(function* () {
      const packs = yield* PackService;
      const images = yield* ImageStore;
      const mine = yield* images.put(owner.id, { bytes: pngSample("mine"), source: "upload" });
      const theirs = yield* images.put(otherUser.id, { bytes: pngSample("x"), source: "upload" });
      const withPortrait = (imageId: string) => ({
        ...draft,
        content: { roles: [{ name: "Joker", image: { imageId } }, { name: "Bane" }] },
      });
      const saved = yield* packs.create(owner.id, withPortrait(mine.id));
      expect(saved.content).toMatchObject({ roles: [{ image: { imageId: mine.id } }, {}] });
      const borrowed = yield* Effect.flip(packs.create(owner.id, withPortrait(theirs.id)));
      expect(borrowed).toMatchObject({ _tag: "LibraryRejectedError" });
      expect(borrowed.message).toContain(theirs.id);
    }).pipe(Effect.provide(service())),
  );
});
