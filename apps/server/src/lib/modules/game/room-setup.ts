import { Effect, Option, Schema } from "effect";
import {
  applySetup,
  displaySwitched,
  makeDisplayEventSchema,
  makeServerMessageSchema,
  type RoomState,
  type Seat,
} from "@partyround/game-core";
import { gameFor, PackBody, RoundSettingsBody, setupActions } from "@partyround/games";
import { GameModeId, RoomSettings } from "@partyround/schema";
import type { RoomRecord } from "./game-codecs";
import { commitRoom, roomContext } from "./room-apply";
import { RoomConnections, Viewer } from "./room-connections";
import { PackRefused } from "./room-errors";
import { RoomStore, type StoredRoom } from "./room-store";
import { openRoom } from "./ws-handler";

// What the worker sends the room to load a pack, or to move on to the next game with one.
export const RoomSetupRequest = Schema.Struct({
  opening: Schema.Struct({ mode: GameModeId, settings: RoomSettings }),
  pack: PackBody,
  round: Schema.optional(RoundSettingsBody),
});
export type RoomSetupRequest = typeof RoomSetupRequest.Type;

// `Switched` carries no game data, so it is encoded the same way for every game.
const noGame = { view: Schema.Never, event: Schema.Never };
const SWITCHED_FOR_PLAYERS = Schema.encodeSync(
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

// Before the game starts the pack waits in the record; once it runs, the game's own transition
// decides whether it is still in setup.
export const loadPack = Effect.fn("loadPack")(function* (request: RoomSetupRequest) {
  const stored = yield* openRoom(request.opening);
  if (stored.definition.id !== request.pack.gameId) {
    return yield* refuse(`This room plays ${stored.definition.id}, not ${request.pack.gameId}`);
  }
  const setup = setupActions(request.pack, request.round);
  const phase = stored.record.room._tag;
  if (phase === "Lobby" || phase === "Starting") return yield* keepPending(stored, setup);
  if (phase === "Finished") return yield* refuse("The game is over; start the next one first");
  return yield* applyNow(stored, setup);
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
  const forPlayers = SWITCHED_FOR_PLAYERS({ _tag: "Switched", mode });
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
