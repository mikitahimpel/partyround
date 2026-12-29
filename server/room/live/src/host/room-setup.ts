import { Effect, Option, Schema } from "effect";
import {
  applySetup,
  displaySwitched,
  makeDisplayEventSchema,
  makeServerMessageSchema,
  type RoomState,
  type Seat,
} from "@partyround/game-sdk";
import { gameFor, setupActions } from "@partyround/games";
import type { RoomPack } from "@partyround/schema";
import type { RoomSetupRequest } from "@partyround/server-room-contract";
import type { RoomRecord } from "./game-codecs";
import { commitRoom, roomContext } from "./room-apply";
import { RoomConnections, Viewer } from "./room-connections";
import { PackRefused } from "./room-errors";
import { RoomStore, type StoredRoom } from "./room-store";
import { openRoom } from "./ws-handler";

// `Switched` and `PackLoaded` carry no game data, so they are encoded the same way for every
// game.
const noGame = { view: Schema.Never, event: Schema.Never };
const ROOM_MESSAGE_FOR_PLAYERS = Schema.encodeSync(
  Schema.fromJsonString(makeServerMessageSchema(noGame)),
);
const SWITCHED_FOR_DISPLAYS = Schema.encodeSync(
  Schema.fromJsonString(makeDisplayEventSchema(Schema.Never)),
);

const refuse = (message: string) => Effect.fail(new PackRefused({ message }));

const keepPending = Effect.fn("keepPending")(function* (
  stored: StoredRoom,
  setup: ReadonlyArray<unknown>,
) {
  const store = yield* RoomStore;
  yield* store.save({ ...stored, record: { ...stored.record, setup } });
});

const applyNow = Effect.fn("applyNow")(function* (
  stored: StoredRoom,
  setup: ReadonlyArray<unknown>,
) {
  const context = yield* roomContext(stored);
  const applied = applySetup(stored.definition, stored.record.room, setup, context);
  if (applied._tag === "Failure") return yield* refuse(applied.failure.message);
  const record = { ...stored.record, room: applied.success.state };
  yield* commitRoom({ definition: stored.definition, record }, applied.success.events);
});

// Players hear which pack waits, so every lobby names it at once; a TV has no lobby row.
const announcePack = Effect.fn("announcePack")(function* (pack: RoomPack | undefined) {
  if (pack === undefined) return;
  const connections = yield* RoomConnections;
  const message = ROOM_MESSAGE_FOR_PLAYERS({ _tag: "PackLoaded", pack });
  for (const connection of connections.list()) {
    if (!Viewer.$is("Display")(connection.viewer)) connection.send(message);
  }
});

// Before the game starts the pack waits in the record; once it runs, the game's own transition
// decides whether it is still in setup.
export const loadPack = Effect.fn("loadPack")(function* (request: RoomSetupRequest) {
  const stored = yield* openRoom(request.opening);
  if (stored.definition.id !== request.pack.gameId) {
    return yield* refuse(`This room plays ${stored.definition.id}, not ${request.pack.gameId}`);
  }
  const setup = setupActions(request.pack, request.round);
  const phase = stored.record.room._tag;
  if (phase === "Finished") return yield* refuse("The game is over; start the next one first");
  if (phase === "Lobby" || phase === "Starting") yield* keepPending(stored, setup);
  else yield* applyNow(stored, setup);
  yield* announcePack(request.opening.settings.pack);
});

const toLobbySeat = (seat: Seat): Seat => ({ ...seat, readiness: "waiting" });

const lobbyOf = (current: Option.Option<StoredRoom>): RoomState<unknown> => ({
  _tag: "Lobby",
  seats: Option.match(current, {
    onNone: () => [],
    onSome: (stored) => stored.record.room.seats.map(toLobbySeat),
  }),
});

const announceSwitch = Effect.fn("announceSwitch")(function* (mode: string) {
  const connections = yield* RoomConnections;
  const forPlayers = ROOM_MESSAGE_FOR_PLAYERS({ _tag: "Switched", mode });
  const forDisplays = SWITCHED_FOR_DISPLAYS(displaySwitched(mode));
  for (const connection of connections.list()) {
    const message = Viewer.$is("Display")(connection.viewer) ? forDisplays : forPlayers;
    connection.send(message);
  }
});

// The table stays seated and goes back to the lobby of the next game, with its pack waiting.
export const switchGame = Effect.fn("switchGame")(function* (request: RoomSetupRequest) {
  const store = yield* RoomStore;
  const current = yield* store.load();
  const definition = gameFor(request.pack.gameId);
  const config = yield* Schema.decodeUnknownEffect(definition.schemas.config)(
    request.opening.settings,
  ).pipe(Effect.orDie);
  const setup = setupActions(request.pack, request.round);
  const record: RoomRecord = { config, room: lobbyOf(current), timers: [], setup };
  yield* store.save({ definition, record });
  yield* announceSwitch(definition.id);
});
