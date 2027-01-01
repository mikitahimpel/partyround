import { Clock, Effect, Option, Schema } from "effect";
import {
  applySetup,
  displaySwitched,
  findSeat,
  makeDisplayEventSchema,
  type RoomMember,
  makeServerMessageSchema,
  pauseTimers,
  resumeTimers,
  RoomState,
  ServerMessage,
  type Seat,
} from "@partyround/game-sdk";
import { gameFor, setupActions } from "@partyround/games";
import type { RoomPack } from "@partyround/schema";
import type { NightMove, RoomSetupRequest } from "@partyround/server-room-contract";
import type { RoomRecord } from "./game-codecs";
import { broadcast, commitRoom, roomContext, scheduleAlarm } from "./room-apply";
import { RoomConnections, Viewer } from "./room-connections";
import { PackRefused } from "./room-errors";
import { enterTable } from "./room-meta-sync";
import { RoomStore, type StoredRoom } from "./room-store";
import { openRoom, type RoomOpening } from "./ws-handler";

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
  const message = ROOM_MESSAGE_FOR_PLAYERS(ServerMessage.PackLoaded({ pack }));
  for (const connection of connections.list()) {
    if (!Viewer.$is("Display")(connection.viewer)) connection.send(message);
  }
});

// Before the game starts the pack waits in the record; once it runs, the game's own transition
// decides whether it is still in setup.
export const loadPack = Effect.fn("loadPack")(function* (request: RoomSetupRequest) {
  const stored = yield* openRoom(request.opening);
  const pack = request.pack;
  if (pack === undefined) return yield* refuse("No pack to load");
  if (stored.definition.id !== pack.gameId) {
    return yield* refuse(`This room plays ${stored.definition.id}, not ${pack.gameId}`);
  }
  const setup = setupActions(pack, request.round);
  const phase = stored.record.room._tag;
  if (phase === "Finished") return yield* refuse("The game is over; start the next one first");
  if (phase === "Lobby" || phase === "Starting") yield* keepPending(stored, setup);
  else yield* applyNow(stored, setup);
  yield* announcePack(request.opening.settings.pack);
});

const toLobbySeat = (seat: Seat): Seat => ({ ...seat, readiness: "waiting" });

const lobbyOf = (current: Option.Option<StoredRoom>): RoomState<unknown> =>
  RoomState.Lobby({
    seats: Option.match(current, {
      onNone: () => [],
      onSome: (stored) => stored.record.room.seats.map(toLobbySeat),
    }),
  });

const memberSeat = (member: RoomMember): Seat => ({
  playerId: member.playerId,
  name: member.name,
  role: member.role,
  presence: "online",
  readiness: "waiting",
});

// The next game seats everyone in the room: the players the last game had, and every member
// connected now whom it had not (someone who came between games, or whose seat a closing socket
// took during the switch). Presence is the sockets', not the last game's.
const seatedForNext = (
  seats: ReadonlyArray<Seat>,
  members: ReadonlyArray<RoomMember>,
  connected: ReadonlySet<string>,
): ReadonlyArray<Seat> => {
  const kept = seats.map((seat) => ({
    ...toLobbySeat(seat),
    presence: connected.has(seat.playerId) ? ("online" as const) : ("offline" as const),
  }));
  const joined = members.filter(
    (member) => connected.has(member.playerId) && findSeat(seats, member.playerId) === undefined,
  );
  return [...kept, ...joined.map(memberSeat)];
};

const connectedPlayers = Effect.gen(function* () {
  const connections = yield* RoomConnections;
  const players = connections
    .list()
    .flatMap((connection) =>
      Viewer.$is("Player")(connection.viewer) ? [connection.viewer.playerId] : [],
    );
  return new Set(players);
});

const nextTable = Effect.fn("nextTable")(function* (current: Option.Option<StoredRoom>) {
  const store = yield* RoomStore;
  const meta = yield* store.loadMeta();
  const members = Option.match(meta, { onNone: () => [], onSome: (kept) => kept.members });
  const seats = Option.match(current, {
    onNone: () => [],
    onSome: (stored) => stored.record.room.seats,
  });
  return RoomState.Lobby({ seats: seatedForNext(seats, members, yield* connectedPlayers) });
});

const announceSwitch = Effect.fn("announceSwitch")(function* (mode: string) {
  const connections = yield* RoomConnections;
  const forPlayers = ROOM_MESSAGE_FOR_PLAYERS(ServerMessage.Switched({ mode }));
  const forDisplays = SWITCHED_FOR_DISPLAYS(displaySwitched(mode));
  for (const connection of connections.list()) {
    const message = Viewer.$is("Display")(connection.viewer) ? forDisplays : forPlayers;
    connection.send(message);
  }
});

// A game set aside keeps its clock still: its pending timers wait with the moment they stopped.
const setAside = (record: RoomRecord, now: number): RoomRecord => {
  if (record.timers.length === 0) return record;
  return { ...record, timers: [], paused: pauseTimers(record.timers, now) };
};

// The players who are here now keep their presence in the game they return to. A countdown that
// was running when the game was set aside starts over from the lobby.
const returningSeats = (shelved: ReadonlyArray<Seat>, present: ReadonlyArray<Seat>) =>
  shelved.map((seat) => ({
    ...seat,
    presence: findSeat(present, seat.playerId)?.presence ?? "offline",
  }));

const returningRoom = (
  room: RoomState<unknown>,
  present: ReadonlyArray<Seat>,
): RoomState<unknown> => {
  const seats = returningSeats(room.seats, present);
  if (room._tag === "Starting") return RoomState.Lobby({ seats: seats.map(toLobbySeat) });
  return { ...room, seats };
};

const bringBack = (record: RoomRecord, present: ReadonlyArray<Seat>, now: number): RoomRecord => {
  const room = returningRoom(record.room, present);
  const { paused, ...rest } = record;
  if (room._tag !== "Playing" || paused === undefined) return { ...record, room };
  return { ...rest, room, timers: [...record.timers, ...resumeTimers(paused, now)] };
};

const freshGame = (request: RoomSetupRequest, current: Option.Option<StoredRoom>) =>
  Effect.gen(function* () {
    const definition = gameFor(request.opening.mode);
    const config = yield* Schema.decodeUnknownEffect(definition.schemas.config)(
      request.opening.settings,
    ).pipe(Effect.orDie);
    const lobby: RoomRecord = { config, room: yield* nextTable(current), timers: [] };
    if (request.pack === undefined) return { definition, record: lobby } satisfies StoredRoom;
    const setup = setupActions(request.pack, request.round);
    return { definition, record: { ...lobby, setup } } satisfies StoredRoom;
  });

const shelveCurrent = Effect.fn("shelveCurrent")(function* (
  current: Option.Option<StoredRoom>,
  move: NightMove,
  now: number,
) {
  if (Option.isNone(current)) return;
  const store = yield* RoomStore;
  const stored = current.value;
  yield* store.shelve(move.leaving, { ...stored, record: setAside(stored.record, now) });
});

const returningGame = Effect.fn("returningGame")(function* (
  current: Option.Option<StoredRoom>,
  move: NightMove,
  now: number,
) {
  const store = yield* RoomStore;
  const shelved = yield* store.takeShelved(move.entering);
  const present = Option.match(current, {
    onNone: () => [],
    onSome: (stored) => stored.record.room.seats,
  });
  return Option.map(shelved, (stored) => ({
    ...stored,
    record: bringBack(stored.record, present, now),
  }));
});

// Starts the room's next game with the table seated. In a game night the game it leaves is set
// aside, and a game it returns to comes back as it was; any other game opens its lobby with its
// pack waiting.
export const startSession = Effect.fn("startSession")(function* (request: RoomSetupRequest) {
  const store = yield* RoomStore;
  const now = yield* Clock.currentTimeMillis;
  const current = yield* store.load();
  const move = request.move;
  if (move !== undefined) yield* shelveCurrent(current, move, now);
  const returning =
    move === undefined ? Option.none<StoredRoom>() : yield* returningGame(current, move, now);
  const next = Option.isSome(returning) ? returning.value : yield* freshGame(request, current);
  yield* store.save(next);
  yield* scheduleAlarm(next);
  // A client keeps its session when the game stays the same (a night of two quizzes): it gets
  // the new game's snapshot. Only a different game makes it reload the room and join that one.
  const sameGame = Option.isSome(current) && current.value.definition.id === next.definition.id;
  if (sameGame) yield* broadcast(next, []);
  else yield* announceSwitch(next.definition.id);
  yield* enterTable(next, move?.entering);
});

// Ends the game on the table: the players stay seated in a lobby of the same game, with no pack
// waiting, until the next session starts. Clients that know only games see that lobby.
export const endSession = Effect.fn("endSession")(function* (opening: RoomOpening) {
  const store = yield* RoomStore;
  const stored = yield* openRoom(opening);
  const lobby = lobbyOf(Option.some(stored));
  const next: StoredRoom = {
    definition: stored.definition,
    record: { config: stored.record.config, room: lobby, timers: [] },
  };
  yield* store.save(next);
  yield* scheduleAlarm(next);
  yield* broadcast(next, []);
  yield* enterTable(next, undefined);
});
