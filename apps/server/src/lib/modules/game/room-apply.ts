import { Clock, Effect, Random, Schema } from "effect";
import {
  applyTimerCommands,
  displaySnapshot,
  projectDisplayView,
  nextTimerAt,
  projectRoomForPlayer,
  transitionRoom,
  type ProtocolError,
  type Rejected,
  type RoomEvent,
  type RoomInput,
  type ServerMessage,
} from "@partyround/game-core";
import { codecsFor } from "./game-codecs";
import { RoomAlarm, RoomConnections, Viewer } from "./room-connections";
import { RoomStore, type StoredRoom } from "./room-store";

// A room with no activity for a day is deleted by the alarm.
export const IDLE_TIMEOUT_MS = 24 * 60 * 60 * 1000;
const SEED_RANGE = 2 ** 31;

const encodeFor = (stored: StoredRoom) =>
  Schema.encodeSync(Schema.fromJsonString(codecsFor(stored.definition).serverMessage));

const encodeDisplayFor = (stored: StoredRoom) =>
  Schema.encodeSync(Schema.fromJsonString(codecsFor(stored.definition).displayEvent));

const snapshotFor = (stored: StoredRoom, playerId: string): ServerMessage<unknown, unknown> => ({
  _tag: "Snapshot",
  room: projectRoomForPlayer(stored.definition, stored.record.room, playerId),
});

// Displays get the public projection only, and no game events: an event is written for players
// and may name what a player just did before the reveal.
export const encodeDisplaySnapshot = (stored: StoredRoom) => {
  const timerEndsAt = nextTimerAt(stored.record.timers);
  const view = projectDisplayView(stored.definition, stored.record.room, timerEndsAt);
  return encodeDisplayFor(stored)(displaySnapshot(view));
};

export const broadcast = Effect.fn("broadcast")(function* (
  stored: StoredRoom,
  events: ReadonlyArray<RoomEvent<unknown>>,
) {
  const connections = yield* RoomConnections;
  const encode = encodeFor(stored);
  const eventMessages = events.map((event) => encode({ _tag: "Event", event }));
  const displayMessage = encodeDisplaySnapshot(stored);
  const sendPlayer = (playerId: string, send: (message: string) => void) => {
    send(encode(snapshotFor(stored, playerId)));
    for (const message of eventMessages) send(message);
  };
  for (const connection of connections.list()) {
    Viewer.$match(connection.viewer, {
      Player: ({ playerId }) => sendPlayer(playerId, connection.send),
      Display: () => connection.send(displayMessage),
    });
  }
});

export const encodeRejection = (stored: StoredRoom, error: Rejected | ProtocolError) =>
  encodeFor(stored)({ _tag: "Rejected", reason: error.reason, message: error.message });

export const scheduleAlarm = Effect.fn("scheduleAlarm")(function* (stored: StoredRoom) {
  const alarm = yield* RoomAlarm;
  const now = yield* Clock.currentTimeMillis;
  const idleAt = now + IDLE_TIMEOUT_MS;
  alarm.scheduleAt(Math.min(nextTimerAt(stored.record.timers) ?? idleAt, idleAt));
});

const remainingTimers = (stored: StoredRoom, step: ReturnType<typeof transitionRoom>) => {
  if (step._tag === "Failure" || step.success.state._tag === "Finished") return [];
  return applyTimerCommands(stored.record.timers, step.success.timers);
};

export const applyInput = Effect.fn("applyInput")(function* (
  stored: StoredRoom,
  input: RoomInput<unknown>,
) {
  const store = yield* RoomStore;
  const now = yield* Clock.currentTimeMillis;
  const seed = yield* Random.nextIntBetween(0, SEED_RANGE);
  const context = { now, seed, config: stored.record.config };
  const result = transitionRoom(stored.definition, stored.record.room, input, context);
  const step = yield* Effect.fromResult(result);
  const record = { ...stored.record, room: step.state, timers: remainingTimers(stored, result) };
  const next: StoredRoom = { definition: stored.definition, record };
  yield* store.save(next);
  yield* broadcast(next, step.events);
  yield* scheduleAlarm(next);
  return next;
});
