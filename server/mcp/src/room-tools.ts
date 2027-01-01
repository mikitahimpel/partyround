import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { GameModeId, hasGameChosen, type Room, UiLocale } from "@partyround/schema";
import type { RoundSettingsBody } from "@partyround/games";
import { LibraryTitle, type NightRound } from "@partyround/protocol-library";
import { PackPictures, PackService, RoomPlanService } from "@partyround/server-library-contract";
import { RoomService } from "@partyround/server-room-contract";
import { asToolOutcome } from "./library-failures";
import { PackSummary, RoundInput } from "./library-tool-schemas";
import { LibraryToolFailure, McpItemNotFound } from "./mcp-errors";
import { McpLinks, type McpLinksShape } from "./mcp-links";
import { McpPrincipal } from "./mcp-principal";
import { McpQuota } from "./mcp-quota";
import { makeRoundResolver } from "./round-packs";

// A room holds its host and up to this many in all; each game may seat fewer.
const MIN_SEATS = 2;
const MAX_SEATS = 20;
const DEFAULT_SEATS = 8;
const QUEUE_MAX = 50;

const RoomCode = Schema.String.annotate({ description: "The room's join code" });
const RoomRef = { code: RoomCode };

const QueuedGameView = Schema.Struct({
  id: Schema.String.annotate({ description: "The queued game's id, for reorder and remove" }),
  gameId: GameModeId,
  packId: Schema.optional(Schema.String),
  packTitle: Schema.optional(Schema.String),
});

export const RoomView = Schema.Struct({
  code: RoomCode,
  name: Schema.String,
  status: Schema.String.annotate({
    description: "created (not opened yet), open, active (a game on), completed or archived",
  }),
  currentGame: Schema.optional(GameModeId).annotate({
    description: "The game on the room's table or played last; none before the first game",
  }),
  gamesPlayed: Schema.Number,
  queue: Schema.Array(QueuedGameView).annotate({
    description: "The games the room plays next, first to last",
  }),
  hostLink: Schema.String.annotate({ description: "The host's room screen" }),
  joinLink: Schema.String.annotate({ description: "Players open this on their phones" }),
  tvLink: Schema.String.annotate({ description: "Open on a TV and enter the room's code" }),
});
export type RoomView = typeof RoomView.Type;

const RoomWithPacks = Schema.Struct({
  room: RoomView,
  newPacks: Schema.Array(PackSummary).annotate({
    description: "Packs saved to the library for games given with a new pack",
  }),
});

const Seats = Schema.Int.check(Schema.isBetween({ minimum: MIN_SEATS, maximum: MAX_SEATS }));

export const ListRooms = Tool.make("list_rooms", {
  description: "Lists the user's rooms: each with its status, games played and queue.",
  success: Schema.Struct({ rooms: Schema.Array(RoomView) }),
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "List rooms")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const GetRoom = Tool.make("get_room", {
  description: "Returns one room by its code: its status, the game on it and its queue.",
  parameters: Schema.Struct(RoomRef),
  success: RoomView,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Get a room")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Idempotent, true);

export const CreateRoom = Tool.make("create_room", {
  description:
    "Creates a room: a name, its language and how many it holds. A room plays any number of " +
    "games one after another; `games` queues them in order, each a saved pack " +
    "({ gameId, packId }) or a new one ({ gameId, newPack: { title, language, content } }), " +
    "which is saved to the library first. The room can be made ahead of time; nothing starts " +
    "until start_next or start_game.",
  parameters: Schema.Struct({
    name: LibraryTitle,
    language: Schema.optional(UiLocale),
    maxPlayers: Schema.optional(Seats).annotate({
      description: `Everyone the room holds, the host included (default ${DEFAULT_SEATS})`,
    }),
    games: Schema.optional(Schema.Array(RoundInput).check(Schema.isMaxLength(QUEUE_MAX))),
  }),
  success: RoomWithPacks,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Create a room");

export const QueueGame = Tool.make("queue_game", {
  description:
    "Adds a game at the end of a room's queue, with a saved pack ({ gameId, packId }) or a new " +
    "one ({ gameId, newPack }), and optional round settings.",
  parameters: Schema.Struct({ ...RoomRef, game: RoundInput }),
  success: RoomWithPacks,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Queue a game");

export const ReorderQueue = Tool.make("reorder_queue", {
  description:
    "Puts a room's queue in the order of `ids` (queued game ids, first to last); games left " +
    "out keep their place after them.",
  parameters: Schema.Struct({
    ...RoomRef,
    ids: Schema.Array(Schema.String).check(Schema.isMaxLength(QUEUE_MAX)),
  }),
  success: RoomView,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Reorder a room's queue");

export const RemoveQueuedGame = Tool.make("remove_queued_game", {
  description: "Takes a game off a room's queue. Its pack stays in the library.",
  parameters: Schema.Struct({ ...RoomRef, id: Schema.String }),
  success: RoomView,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
})
  .annotate(Tool.Title, "Remove a queued game")
  .annotate(Tool.Destructive, true);

export const StartNext = Tool.make("start_next", {
  description:
    "Starts the first game of a room's queue in the room: the same code, players and TV; the " +
    "players wait in its lobby until the host starts it.",
  parameters: Schema.Struct(RoomRef),
  success: RoomView,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Start the next game");

export const StartGame = Tool.make("start_game", {
  description: "Starts any game in a room now, with a saved pack or a new one, outside its queue.",
  parameters: Schema.Struct({ ...RoomRef, game: RoundInput }),
  success: RoomWithPacks,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Start a game");

export const RoomReadToolkit = Toolkit.make(ListRooms, GetRoom);
export const RoomWriteToolkit = Toolkit.make(
  CreateRoom,
  QueueGame,
  ReorderQueue,
  RemoveQueuedGame,
  StartNext,
  StartGame,
);

export const roomView = (links: McpLinksShape, room: Room): RoomView => ({
  code: room.code,
  name: room.name,
  status: room.status,
  ...(hasGameChosen(room) ? { currentGame: room.mode } : {}),
  gamesPlayed: room.gamesPlayed ?? 0,
  queue: (room.queue ?? []).map(({ id, gameId, packId, packTitle }) => ({
    id,
    gameId,
    ...(packId === undefined ? {} : { packId }),
    ...(packTitle === undefined ? {} : { packTitle }),
  })),
  hostLink: links.hostRoom(room.code),
  joinLink: links.joinRoom(room.code),
  tvLink: links.display(),
});

const ownerId = McpPrincipal.useSync((principal) => principal.userId);

// Another account's room reads as missing, as its packs do.
const ownedRoom = (rooms: RoomService["Service"], owner: string, code: string) =>
  rooms.getByCode(code).pipe(
    Effect.catchTag("RoomNotFoundError", () => Effect.succeed(undefined)),
    Effect.flatMap((room) =>
      room !== undefined && room.createdBy === owner
        ? Effect.succeed(room)
        : Effect.fail(new McpItemNotFound({ message: `No room "${code}" in this account` })),
    ),
  );

export const RoomReadToolkitLive = RoomReadToolkit.toLayer(
  Effect.gen(function* () {
    const rooms = yield* RoomService;
    const links = yield* McpLinks;

    return RoomReadToolkit.of({
      list_rooms: () =>
        ownerId.pipe(
          Effect.flatMap(rooms.listByUser),
          Effect.map((found) => ({ rooms: found.map((room) => roomView(links, room)) })),
          asToolOutcome,
        ),
      get_room: ({ code }) =>
        ownerId.pipe(
          Effect.flatMap((owner) => ownedRoom(rooms, owner, code)),
          Effect.map((room) => roomView(links, room)),
          asToolOutcome,
        ),
    });
  }),
);

export const RoomWriteToolkitLive = RoomWriteToolkit.toLayer(
  Effect.gen(function* () {
    const rooms = yield* RoomService;
    const plans = yield* RoomPlanService;
    const packs = yield* PackService;
    const pictures = yield* PackPictures;
    const links = yield* McpLinks;
    const quota = yield* McpQuota;
    const resolveRound = makeRoundResolver(packs, pictures, links);

    const writing = <A, E, R>(change: (owner: string) => Effect.Effect<A, E, R>) =>
      quota.consume("writes").pipe(Effect.andThen(ownerId), Effect.flatMap(change), asToolOutcome);

    const reread = (code: string) =>
      rooms.getByCode(code).pipe(Effect.map((room) => roomView(links, room)));

    // The round settings a game is played with: its game and settings, not its pack.
    const settingsOf = (round: NightRound) =>
      ({
        gameId: round.gameId,
        ...(round.settings === undefined ? {} : { settings: round.settings }),
      }) as RoundSettingsBody;

    // A game as a tool names it, queued in the room; a new pack is saved first.
    const queueRound = Effect.fnUntraced(function* (owner: string, room: Room, game: RoundInput) {
      const resolved = yield* resolveRound(owner, game);
      const { gameId, packId } = resolved.round;
      yield* plans.queueGame(owner, room, { gameId, packId, round: settingsOf(resolved.round) });
      return resolved.saved;
    });

    const savedOf = (saved: ReadonlyArray<PackSummary | undefined>) =>
      saved.flatMap((pack) => (pack === undefined ? [] : [pack]));

    return RoomWriteToolkit.of({
      create_room: ({ name, language, maxPlayers, games }) =>
        writing((owner) =>
          Effect.gen(function* () {
            const seats = maxPlayers ?? DEFAULT_SEATS;
            const settings = { maxPlayers: seats, ...(language === undefined ? {} : { language }) };
            const room = yield* rooms.create({ name, settings, createdBy: owner });
            const saved = yield* Effect.forEach(games ?? [], (game) =>
              queueRound(owner, room, game),
            );
            return { room: yield* reread(room.code), newPacks: savedOf(saved) };
          }),
        ),
      queue_game: ({ code, game }) =>
        writing((owner) =>
          Effect.gen(function* () {
            const room = yield* ownedRoom(rooms, owner, code);
            const saved = yield* queueRound(owner, room, game);
            return { room: yield* reread(code), newPacks: savedOf([saved]) };
          }),
        ),
      reorder_queue: ({ code, ids }) =>
        writing((owner) =>
          ownedRoom(rooms, owner, code).pipe(
            Effect.flatMap((room) => plans.reorderQueue(owner, room, ids)),
            Effect.andThen(reread(code)),
          ),
        ),
      remove_queued_game: ({ code, id }) =>
        writing((owner) =>
          ownedRoom(rooms, owner, code).pipe(
            Effect.flatMap((room) => plans.removeQueued(owner, room, id)),
            Effect.andThen(reread(code)),
          ),
        ),
      start_next: ({ code }) =>
        writing((owner) =>
          ownedRoom(rooms, owner, code).pipe(
            Effect.flatMap((room) => plans.startNext(owner, room)),
            Effect.andThen(reread(code)),
          ),
        ),
      start_game: ({ code, game }) =>
        writing((owner) =>
          Effect.gen(function* () {
            const room = yield* ownedRoom(rooms, owner, code);
            const resolved = yield* resolveRound(owner, game);
            const { gameId, packId } = resolved.round;
            const round = settingsOf(resolved.round);
            yield* plans.startSession(owner, room, { gameId, packId, round });
            return { room: yield* reread(code), newPacks: savedOf([resolved.saved]) };
          }),
        ),
    });
  }),
);
