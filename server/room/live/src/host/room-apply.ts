import { Clock, Effect, Random, Result, Schema } from "effect";
import {
  applySetup,
  applyTimerCommands,
  pauseTimers,
  resumeTimers,
  displaySnapshot,
  projectDisplayView,
  nextTimerAt,
  projectRoomForPlayer,
  transitionRoom,
  type ProtocolError,
  type Rejected,
  type RequestId,
  type RoomEvent,
  type RoomContext,
  type RoomInput,
  type RoomStep,
  type JudgeRequest,
  ServerMessage,
} from "@partyround/game-sdk";
import { codecsFor, type RoomRecord } from "./game-codecs";
import { RoomAlarm, RoomConnections, Viewer } from "./room-connections";
import { RoomStore, type StoredRoom } from "./room-store";

// A room with no activity for a day is deleted by the alarm.
export const IDLE_TIMEOUT_MS = 24 * 60 * 60 * 1000;
const SEED_RANGE = 2 ** 31;

const encodeFor = (stored: StoredRoom) =>
  Schema.encodeSync(Schema.fromJsonString(codecsFor(stored.definition).serverMessage));

const encodeDisplayFor = (stored: StoredRoom) =>
  Schema.encodeSync(Schema.fromJsonString(codecsFor(stored.definition).displayEvent));

const snapshotFor = (stored: StoredRoom, playerId: string): ServerMessage<unknown, unknown> =>
  ServerMessage.Snapshot({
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
  const eventMessages = events.map((event) => encode(ServerMessage.Event({ event })));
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

const withRequestId = (requestId: RequestId | undefined) =>
  requestId === undefined ? {} : { requestId };

export const encodeRejection = (
  stored: StoredRoom,
  error: Rejected | ProtocolError,
  requestId?: RequestId,
) =>
  encodeFor(stored)(
    ServerMessage.Rejected({
      reason: error.reason,
      message: error.message,
      ...withRequestId(requestId),
    }),
  );

export const encodeAcceptance = (stored: StoredRoom, requestId: RequestId) =>
  encodeFor(stored)(ServerMessage.Accepted({ requestId }));

// Answers waiting for the judge are handed over at once, by an alarm that fires right away.
export const scheduleAlarm = Effect.fn("scheduleAlarm")(function* (stored: StoredRoom) {
  const alarm = yield* RoomAlarm;
  const now = yield* Clock.currentTimeMillis;
  const idleAt = now + IDLE_TIMEOUT_MS;
  const judgeAt = (stored.record.judging ?? []).length > 0 ? now : idleAt;
  alarm.scheduleAt(Math.min(nextTimerAt(stored.record.timers) ?? idleAt, idleAt, judgeAt));
});

type Step = RoomStep<unknown, unknown, unknown>;
type Context = RoomContext<unknown>;

type TimerRecord = Pick<RoomRecord, "timers" | "paused">;

// An ended game keeps its timers paused instead of letting them fire, so a resumed game finds
// its clock where it stopped.
const settleTimers = (stored: StoredRoom, step: Step, now: number): TimerRecord => {
  const timers = applyTimerCommands(stored.record.timers, step.timers);
  const wasFinished = stored.record.room._tag === "Finished";
  const isFinished = step.state._tag === "Finished";
  if (isFinished && !wasFinished) return { timers: [], paused: pauseTimers(timers, now) };
  if (isFinished) return { timers: [], paused: stored.record.paused };
  const paused = stored.record.paused;
  if (wasFinished && paused) return { timers: [...resumeTimers(paused, now), ...timers] };
  return { timers };
};

const withTimers = (record: RoomRecord, timers: TimerRecord): RoomRecord => {
  const { paused: _previous, ...rest } = record;
  const base = { ...rest, timers: timers.timers };
  return timers.paused === undefined ? base : { ...base, paused: timers.paused };
};

const chainSteps = (first: Step, second: Step): Step => ({
  state: second.state,
  events: [...first.events, ...second.events],
  timers: [...first.timers, ...second.timers],
  requests: [...(first.requests ?? []), ...(second.requests ?? [])],
});

const withJudging = (record: RoomRecord, requests: ReadonlyArray<JudgeRequest>): RoomRecord => {
  const judging = [...(record.judging ?? []), ...requests];
  const { judging: _previous, ...rest } = record;
  return judging.length === 0 ? rest : { ...rest, judging };
};

// A pack loaded in the lobby is applied the moment the game starts. If the game refuses it, the
// host sets the game up by hand as usual.
const settleSetup = (stored: StoredRoom, step: Step, context: Context) => {
  const setup = stored.record.setup ?? [];
  if (step.state._tag !== "Playing" || setup.length === 0) return { step, setup };
  const applied = applySetup(stored.definition, step.state, setup, context);
  if (Result.isFailure(applied)) return { step, setup: [] };
  return { step: chainSteps(step, applied.success), setup: [] };
};

const withSetup = (record: RoomRecord, setup: ReadonlyArray<unknown>): RoomRecord => {
  const { setup: _previous, ...rest } = record;
  return setup.length === 0 ? rest : { ...rest, setup };
};

export const commitRoom = Effect.fn("commitRoom")(function* (
  next: StoredRoom,
  events: ReadonlyArray<RoomEvent<unknown>>,
) {
  const store = yield* RoomStore;
  yield* store.save(next);
  yield* broadcast(next, events);
  yield* scheduleAlarm(next);
  return next;
});

export const roomContext = Effect.fn("roomContext")(function* (stored: StoredRoom) {
  const now = yield* Clock.currentTimeMillis;
  const seed = yield* Random.nextIntBetween(0, SEED_RANGE);
  return { now, seed, config: stored.record.config } satisfies Context;
});

export const applyInput = Effect.fn("applyInput")(function* (
  stored: StoredRoom,
  input: RoomInput<unknown>,
) {
  const context = yield* roomContext(stored);
  const result = transitionRoom(stored.definition, stored.record.room, input, context);
  const settled = settleSetup(stored, yield* Effect.fromResult(result), context);
  const timers = settleTimers(stored, settled.step, context.now);
  const playing = withTimers({ ...stored.record, room: settled.step.state }, timers);
  const record = withJudging(withSetup(playing, settled.setup), settled.step.requests ?? []);
  return yield* commitRoom({ definition: stored.definition, record }, settled.step.events);
});
