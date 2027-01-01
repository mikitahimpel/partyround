import { DateTime, Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { type GameNight, type GameNightDraft, GameNightId } from "@partyround/protocol-library";
import {
  GameNightService,
  PackPictures,
  PackService,
  RoomPlanService,
} from "@partyround/server-library-contract";
import { asToolOutcome } from "./library-failures";
import {
  Deleted,
  NightInputFields,
  NightSummary,
  NightView,
  SavedNight,
  StartedNightResult,
} from "./library-tool-schemas";
import { LibraryToolFailure } from "./mcp-errors";
import { McpLinks, type McpLinksShape } from "./mcp-links";
import { McpPrincipal } from "./mcp-principal";
import { McpQuota } from "./mcp-quota";
import { makeRoundResolver, type ResolvedRound } from "./round-packs";

const NightRef = { id: GameNightId.annotate({ description: "The game night's id" }) };

export const ListGameNights = Tool.make("list_game_nights", {
  description:
    "Deprecated: rooms replace game nights; use list_rooms. Lists the user's saved game " +
    "nights with their date and games.",
  success: Schema.Struct({ nights: Schema.Array(NightSummary) }),
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "List game nights")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const GetGameNight = Tool.make("get_game_night", {
  description:
    "Deprecated: use get_room. Returns one saved game night with its rounds in play order.",
  parameters: Schema.Struct(NightRef),
  success: NightView,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Get a game night")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const CreateGameNight = Tool.make("create_game_night", {
  description:
    "Deprecated: use create_room with `games`, which makes a room with its games queued. " +
    "Saves a game night: a title, an optional date and notes, and rounds played in order. " +
    "Each round names a saved pack ({ gameId, packId }) or brings a new one " +
    "({ gameId, newPack: { title, language, content } }), which is saved to the library first.",
  parameters: Schema.Struct(NightInputFields),
  success: SavedNight,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Create a game night");

export const UpdateGameNight = Tool.make("update_game_night", {
  description:
    "Deprecated: use queue_game, reorder_queue and remove_queued_game on the room. " +
    "Replaces a game night's title, date, notes and rounds; rounds take saved or new packs " +
    "as in create_game_night.",
  parameters: Schema.Struct({ ...NightRef, ...NightInputFields }),
  success: SavedNight,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Update a game night");

export const DeleteGameNight = Tool.make("delete_game_night", {
  description: "Deprecated: rooms replace game nights. Deletes a saved game night.",
  parameters: Schema.Struct(NightRef),
  success: Deleted,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Delete a game night")
  .annotate(Tool.Destructive, true);

export const StartGameNight = Tool.make("start_game_night", {
  description:
    "Deprecated: use start_next on a room made with create_room. Opens a room named after a " +
    "saved game night, with its games queued and the first one started. Returns the join code and " +
    "links for the host, the players and pairing a TV.",
  parameters: Schema.Struct(NightRef),
  success: StartedNightResult,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Start a game night");

export const GameNightReadToolkit = Toolkit.make(ListGameNights, GetGameNight);
export const GameNightWriteToolkit = Toolkit.make(
  CreateGameNight,
  UpdateGameNight,
  DeleteGameNight,
  StartGameNight,
);

// Optional fields are left out rather than set to undefined, so results stay plain JSON.
const dateOf = (night: GameNight) =>
  night.scheduledFor === undefined
    ? {}
    : { date: DateTime.formatIso(DateTime.makeUnsafe(night.scheduledFor)) };

const nightView = (links: McpLinksShape, night: GameNight): NightView => ({
  id: night.id,
  title: night.title,
  ...dateOf(night),
  ...(night.notes === undefined ? {} : { notes: night.notes }),
  rounds: night.rounds.map((round) => ({ ...round, packLink: links.pack(round.packId) })),
  link: links.night(night.id),
});

const nightSummary = (links: McpLinksShape, night: GameNight): NightSummary => ({
  id: night.id,
  title: night.title,
  ...dateOf(night),
  games: night.rounds.map((round) => round.gameId),
  link: links.night(night.id),
});

type NightInput = Schema.Struct.Type<typeof NightInputFields>;

const ownerId = McpPrincipal.useSync((principal) => principal.userId);

export const GameNightReadToolkitLive = GameNightReadToolkit.toLayer(
  Effect.gen(function* () {
    const nights = yield* GameNightService;
    const links = yield* McpLinks;

    return GameNightReadToolkit.of({
      list_game_nights: () =>
        ownerId.pipe(
          Effect.flatMap(nights.list),
          Effect.map((found) => ({ nights: found.map((night) => nightSummary(links, night)) })),
          asToolOutcome,
        ),
      get_game_night: ({ id }) =>
        ownerId.pipe(
          Effect.flatMap((owner) => nights.get(owner, id)),
          Effect.map((night) => nightView(links, night)),
          asToolOutcome,
        ),
    });
  }),
);

export const GameNightWriteToolkitLive = GameNightWriteToolkit.toLayer(
  Effect.gen(function* () {
    const nights = yield* GameNightService;
    const packs = yield* PackService;
    const pictures = yield* PackPictures;
    const plans = yield* RoomPlanService;
    const links = yield* McpLinks;
    const quota = yield* McpQuota;

    const writing = <A, E, R>(change: (owner: string) => Effect.Effect<A, E, R>) =>
      quota.consume("writes").pipe(Effect.andThen(ownerId), Effect.flatMap(change), asToolOutcome);

    const resolveRound = makeRoundResolver(packs, pictures, links);

    const draftOf = (input: NightInput, rounds: ReadonlyArray<ResolvedRound>): GameNightDraft => ({
      title: input.title,
      ...(input.date === undefined ? {} : { scheduledFor: DateTime.toEpochMillis(input.date) }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
      rounds: rounds.map((resolved) => resolved.round),
    });

    const saveNight = Effect.fnUntraced(function* (
      owner: string,
      input: NightInput,
      store: (draft: GameNightDraft) => Effect.Effect<GameNight, unknown>,
    ) {
      const rounds = yield* Effect.forEach(input.rounds, (round) => resolveRound(owner, round));
      const night = yield* store(draftOf(input, rounds));
      const newPacks = rounds.flatMap((resolved) => (resolved.saved ? [resolved.saved] : []));
      return { night: nightView(links, night), newPacks } satisfies SavedNight;
    });

    return GameNightWriteToolkit.of({
      create_game_night: (input) =>
        writing((owner) => saveNight(owner, input, (draft) => nights.create(owner, draft))),
      update_game_night: ({ id, ...input }) =>
        writing((owner) =>
          // Checked first, so a missing night doesn't leave new packs behind.
          nights
            .get(owner, id)
            .pipe(
              Effect.andThen(saveNight(owner, input, (draft) => nights.update(owner, id, draft))),
            ),
        ),
      delete_game_night: ({ id }) =>
        writing((owner) => nights.remove(owner, id)).pipe(
          Effect.as({ deleted: id, link: links.nights() }),
        ),
      start_game_night: ({ id }) =>
        writing((owner) => plans.start(owner, id)).pipe(
          Effect.map((room) => ({
            code: room.code,
            hostLink: links.hostRoom(room.code),
            joinLink: links.joinRoom(room.code),
            tvLink: links.display(),
            night: links.night(id),
          })),
        ),
    });
  }),
);
