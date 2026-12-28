import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { contentFor } from "@partyround/games";
import {
  type CreatePackPayload,
  type Pack,
  type PackDraft,
  PackDraftInput,
  PackId,
} from "@partyround/protocol-library";
import { GameModeId } from "@partyround/schema";
import { PackPictures, PackService } from "@partyround/server-library-contract";
import { asToolOutcome } from "./library-failures";
import { Deleted, PackResult, PackSummary } from "./library-tool-schemas";
import { LibraryToolFailure } from "./mcp-errors";
import { McpLinks, type McpLinksShape } from "./mcp-links";
import { McpPrincipal } from "./mcp-principal";
import { McpQuota } from "./mcp-quota";

const PackRef = { id: PackId.annotate({ description: "The pack's id" }) };

const PackDraftParam = PackDraftInput.annotate({
  description:
    "The pack: gameId, title, language and the game's content (see list_games for each " +
    "game's authoringGuide and contentSchema). Any item's image is { imageId } from " +
    "upload_image or { generate: prompt } to have the server draw it while saving.",
});

export const ListPacks = Tool.make("list_packs", {
  description: "Lists the packs in the user's library, optionally only those for one game.",
  parameters: Schema.Struct({ gameId: Schema.optional(GameModeId) }),
  success: Schema.Struct({ packs: Schema.Array(PackSummary) }),
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "List packs")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const GetPack = Tool.make("get_pack", {
  description: "Returns one pack with its full content.",
  parameters: Schema.Struct(PackRef),
  success: PackResult,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Get a pack")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const CreatePack = Tool.make("create_pack", {
  description:
    "Saves a new pack to the user's library. The content is checked against the game's " +
    "schema; a rejected field comes back as a tool error naming the field and the limit.",
  parameters: Schema.Struct({ pack: PackDraftParam }),
  success: PackResult,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Create a pack");

export const UpdatePack = Tool.make("update_pack", {
  description:
    "Replaces a pack's title, language and content. A pack keeps the game it was made for.",
  parameters: Schema.Struct({ ...PackRef, pack: PackDraftParam }),
  success: PackResult,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Update a pack")
  .annotate(Tool.Idempotent, true);

export const DeletePack = Tool.make("delete_pack", {
  description: "Deletes a pack. A pack a game night plays must be taken out of the night first.",
  parameters: Schema.Struct(PackRef),
  success: Deleted,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Delete a pack")
  .annotate(Tool.Destructive, true);

export const DuplicatePack = Tool.make("duplicate_pack", {
  description: 'Copies a pack under a new id, with "(copy)" after its title.',
  parameters: Schema.Struct(PackRef),
  success: PackResult,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Duplicate a pack");

export const PackReadToolkit = Toolkit.make(ListPacks, GetPack);
export const PackWriteToolkit = Toolkit.make(CreatePack, UpdatePack, DeletePack, DuplicatePack);

export const packSummary = (links: McpLinksShape, pack: Pack): PackSummary => ({
  id: pack.id,
  gameId: pack.gameId,
  title: pack.title,
  language: pack.language,
  source: pack.source,
  items: contentFor(pack.gameId).summarize(pack.content),
  link: links.pack(pack.id),
});

// Everything Claude saves is marked as its own, so the library can tell it apart.
export const fromMcp = (draft: PackDraft): CreatePackPayload => ({ ...draft, source: "mcp" });

const ownerId = McpPrincipal.useSync((principal) => principal.userId);

export const PackReadToolkitLive = PackReadToolkit.toLayer(
  Effect.gen(function* () {
    const packs = yield* PackService;
    const links = yield* McpLinks;

    const result = (pack: Pack): PackResult => ({ pack, link: links.pack(pack.id) });

    return PackReadToolkit.of({
      list_packs: ({ gameId }) =>
        ownerId.pipe(
          Effect.flatMap((owner) => packs.list(owner, gameId)),
          Effect.map((found) => ({ packs: found.map((pack) => packSummary(links, pack)) })),
          asToolOutcome,
        ),
      get_pack: ({ id }) =>
        ownerId.pipe(
          Effect.flatMap((owner) => packs.get(owner, id)),
          Effect.map(result),
          asToolOutcome,
        ),
    });
  }),
);

export const PackWriteToolkitLive = PackWriteToolkit.toLayer(
  Effect.gen(function* () {
    const packs = yield* PackService;
    const pictures = yield* PackPictures;
    const links = yield* McpLinks;
    const quota = yield* McpQuota;

    const result = (pack: Pack): PackResult => ({ pack, link: links.pack(pack.id) });

    // Every write spends from the user's write quota before it touches the library.
    const writing = <A, E, R>(change: (owner: string) => Effect.Effect<A, E, R>) =>
      quota.consume("writes").pipe(Effect.andThen(ownerId), Effect.flatMap(change), asToolOutcome);

    return PackWriteToolkit.of({
      create_pack: ({ pack }) =>
        writing((owner) =>
          pictures
            .resolve(owner, pack)
            .pipe(Effect.flatMap((draft) => packs.create(owner, fromMcp(draft)))),
        ).pipe(Effect.map(result)),
      update_pack: ({ id, pack }) =>
        writing((owner) =>
          pictures
            .resolve(owner, pack)
            .pipe(Effect.flatMap((draft) => packs.update(owner, id, draft))),
        ).pipe(Effect.map(result)),
      delete_pack: ({ id }) =>
        writing((owner) => packs.remove(owner, id)).pipe(
          Effect.as({ deleted: id, link: links.library() }),
        ),
      duplicate_pack: ({ id }) =>
        writing((owner) => packs.duplicate(owner, id)).pipe(Effect.map(result)),
    });
  }),
);
