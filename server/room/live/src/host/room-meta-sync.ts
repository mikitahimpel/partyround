import { Effect, Option, Result, Schema } from "effect";
import {
  applyTopicAction,
  RoomActionMessage,
  topicsOf,
  withTopics,
  emptyRoomMeta,
  enterGame,
  everyoneAway,
  followGame,
  lobbyView,
  projectDisplayView,
  roomGameOf,
  RoomMessage,
  ROOM_PROTOCOL_VERSION,
  seatMembers,
  touchRoom,
  type PlayerScore,
  type RoomMeta,
} from "@partyround/game-sdk";
import { bigScreens } from "@partyround/games";
import { RoomConnections, RoomResults } from "./room-connections";
import { RoomStore, type StoredRoom } from "./room-store";

const encodeRoomMessage = Schema.encodeSync(Schema.fromJsonString(RoomMessage));

export const roomMessageOf = (meta: RoomMeta) =>
  encodeRoomMessage(RoomMessage.make({ room: lobbyView(meta) }));

// A game's final scores, as its big screen ranks them on the podium. A game that ranks teams or
// shows progress has no player scores to add to the room's totals.
const scoresOf = (stored: StoredRoom): ReadonlyArray<PlayerScore> | undefined => {
  const view = projectDisplayView(stored.definition, stored.record.room, undefined).room;
  if (view._tag !== "Finished") return undefined;
  const entry = bigScreens[stored.definition.id as keyof typeof bigScreens];
  if (entry === undefined) return undefined;
  const standings = entry.use((_mode, _game, bigScreen) =>
    bigScreen.standings(view.game as never, view.seats),
  );
  if (standings._tag !== "Scores") return undefined;
  return standings.entries.flatMap((entry) =>
    entry.standee._tag === "Player"
      ? [{ playerId: entry.standee.playerId, points: entry.points ?? 0 }]
      : [],
  );
};

const loadMeta = Effect.gen(function* () {
  const store = yield* RoomStore;
  return Option.getOrElse(yield* store.loadMeta(), () => emptyRoomMeta);
});

/** Sends the room to every client of protocol 2; clients of protocol 1 never hear of it. */
export const announceRoom = Effect.fn("announceRoom")(function* (meta: RoomMeta) {
  const connections = yield* RoomConnections;
  const message = roomMessageOf(meta);
  for (const connection of connections.list()) {
    if (connection.version >= ROOM_PROTOCOL_VERSION) connection.send(message);
  }
});

const saveAndAnnounce = Effect.fn("saveAndAnnounce")(function* (meta: RoomMeta) {
  const store = yield* RoomStore;
  yield* store.saveMeta(meta);
  yield* announceRoom(meta);
});

const tableOf = (stored: StoredRoom) => roomGameOf(stored.definition.id, stored.record.room._tag);

/**
 * The room follows the game on the table after every step: who is seated, and the game's result
 * once it finishes. It is saved and sent only when it changed.
 */
export const followTable = Effect.fn("followTable")(function* (stored: StoredRoom) {
  const meta = yield* loadMeta;
  const seated = seatMembers(meta, stored.record.room.seats);
  const next = followGame(seated, tableOf(stored), () => scoresOf(stored));
  if (JSON.stringify(next) === JSON.stringify(meta)) return;
  yield* saveAndAnnounce(next);
  // followGame keeps the results as they were unless the game has just finished with scores.
  if (next.results !== seated.results) yield* keepResult(next);
});

const nameIn = (meta: RoomMeta, playerId: string) =>
  meta.members.find((member) => member.playerId === playerId)?.name ?? playerId;

const keepResult = Effect.fn("keepResult")(function* (meta: RoomMeta) {
  const kept = meta.results.at(-1);
  if (kept === undefined) return;
  const results = yield* RoomResults;
  const scores = kept.result.scores.map((score) => ({
    ...score,
    name: nameIn(meta, score.playerId),
  }));
  yield* results.record(scores);
});

/** The next game is on the table: a game night names it by its place in the night. */
export const enterTable = Effect.fn("enterTable")(function* (
  stored: StoredRoom,
  nightIndex: number | undefined,
) {
  const meta = yield* loadMeta;
  const seated = seatMembers(meta, stored.record.room.seats);
  yield* saveAndAnnounce(enterGame(seated, tableOf(stored), nightIndex));
});

/** Sends the room as it is, for a client that just arrived. */
export const reannounceRoom = Effect.gen(function* () {
  yield* announceRoom(yield* loadMeta);
});

/**
 * The room's message for one client of `version` arriving at `stored`, or none for an older
 * client. It names the game on the table even before anyone has taken a step in it.
 */
export const roomMessageFor = Effect.fn("roomMessageFor")(function* (
  stored: StoredRoom,
  version: number,
) {
  if (version < ROOM_PROTOCOL_VERSION) return Option.none<string>();
  const meta = yield* loadMeta;
  const seated = seatMembers(meta, stored.record.room.seats);
  const shown = followGame(seated, tableOf(stored), () => undefined);
  return Option.some(roomMessageOf(shown));
});

/**
 * The idle room forgets its games with `wipe` and keeps what it knows of its members and their
 * results, everyone offline: the room outlives its games, and a player who comes back finds it.
 */
export const forgetGames = Effect.fn("forgetGames")(function* (wipe: Effect.Effect<void>) {
  const store = yield* RoomStore;
  const meta = yield* store.loadMeta();
  yield* wipe;
  if (Option.isNone(meta)) return;
  const { game: _forgotten, ...kept } = everyoneAway(meta.value);
  yield* store.saveMeta(kept);
});

/** Tells clients of protocol 2 that the room changed outside its socket (its queue). */
export const announceChange = Effect.gen(function* () {
  yield* saveAndAnnounce(touchRoom(yield* loadMeta));
});

const decodeRoomAction = Schema.decodeUnknownOption(Schema.fromJsonString(RoomActionMessage));

const isHostOf = (meta: RoomMeta, playerId: string) =>
  meta.members.some((member) => member.playerId === playerId && member.role === "host");

/**
 * Takes a player's frame if it is an action on the room itself (its topics) rather than on the
 * game, and answers whether it was. A refused action changes nothing: the room the player sees
 * stays as it was.
 */
export const receiveRoomAction = Effect.fn("receiveRoomAction")(function* (
  playerId: string,
  frame: string,
) {
  const decoded = decodeRoomAction(frame);
  if (Option.isNone(decoded)) return false;
  const meta = yield* loadMeta;
  const actor = { playerId, isHost: isHostOf(meta, playerId) };
  const action = decoded.value.action;
  const topics = applyTopicAction(topicsOf(meta), actor, action, crypto.randomUUID());
  if (Result.isFailure(topics)) {
    yield* Effect.logInfo("Room action refused", topics.failure);
    return true;
  }
  yield* saveAndAnnounce(withTopics(meta, topics.success));
  return true;
});
