import { Clock, Effect, Option, Schema } from "effect";
import {
  admit,
  decodeMessage,
  dueTimers,
  emptyRoom,
  onlineSeats,
  playerInput,
  roomInputOf,
  type AdmissionRequest,
  type ClientMessage,
  type ProtocolError,
  type Rejected,
  type RoomInput,
  type RoomState,
} from "@partyround/game-sdk";
import { gameFor } from "@partyround/games";
import type { GameModeId, RoomSettings } from "@partyround/schema";
import { codecsFor } from "./game-codecs";
import { applyInput, encodeAcceptance, encodeRejection } from "./room-apply";
import { AdmissionDenied, RoomNotOpened } from "./room-errors";
import { reannounceRoom } from "./room-meta-sync";
import { RoomStore, type StoredRoom } from "./room-store";

export interface RoomOpening {
  readonly mode: GameModeId;
  readonly settings: RoomSettings;
}

export interface Arrival extends AdmissionRequest {
  readonly playerId: string;
  readonly name: string;
}

const loadRoom = Effect.fn("loadRoom")(function* () {
  const store = yield* RoomStore;
  const stored = yield* store.load();
  return yield* Option.match(stored, {
    onNone: () => Effect.fail(new RoomNotOpened()),
    onSome: Effect.succeed,
  });
});

export const openRoom = Effect.fn("openRoom")(function* (opening: RoomOpening) {
  const store = yield* RoomStore;
  const stored = yield* store.load();
  if (Option.isSome(stored)) return stored.value;
  const definition = gameFor(opening.mode);
  const config = yield* Schema.decodeUnknownEffect(definition.schemas.config)(
    opening.settings,
  ).pipe(Effect.orDie);
  return { definition, record: { config, room: emptyRoom(), timers: [] } } satisfies StoredRoom;
});

const toInput = (
  room: RoomState<unknown>,
  playerId: string,
  message: ClientMessage<unknown>,
): RoomInput<unknown> => {
  if (message._tag === "Game") return playerInput(room, playerId, message.action);
  return roomInputOf(message.command, playerId);
};

const ensureAdmitted = (stored: StoredRoom, request: AdmissionRequest) => {
  const admission = admit(stored.record.room, request);
  if (admission._tag === "Admitted") return Effect.void;
  return Effect.fail(new AdmissionDenied({ code: admission.code, message: admission.message }));
};

export const connect = Effect.fn("connect")(function* (opening: RoomOpening, arrival: Arrival) {
  const stored = yield* openRoom(opening);
  yield* ensureAdmitted(stored, arrival);
  const role = arrival.playerId === arrival.ownerId ? "host" : "guest";
  const input = { _tag: "Join", playerId: arrival.playerId, name: arrival.name, role } as const;
  yield* applyInput(stored, input);
  // A player back on a seat that never went offline changes nothing in the room; the socket
  // that just opened still has to hear it.
  yield* reannounceRoom;
});

// The sender hears how its message went, after the snapshot every player gets. A message that
// named itself is answered either way; one that did not hears only a refusal, as before ids.
const acceptance = (stored: StoredRoom, message: ClientMessage<unknown>) =>
  message.requestId === undefined
    ? Option.none<string>()
    : Option.some(encodeAcceptance(stored, message.requestId));

const handleMessage = Effect.fn("handleMessage")(function* (
  stored: StoredRoom,
  playerId: string,
  message: ClientMessage<unknown>,
) {
  const refuse = (error: Rejected) =>
    Effect.succeed(Option.some(encodeRejection(stored, error, message.requestId)));
  return yield* applyInput(stored, toInput(stored.record.room, playerId, message)).pipe(
    Effect.as(acceptance(stored, message)),
    Effect.catchTag("Rejected", refuse),
  );
});

export const receive = Effect.fn("receive")(function* (playerId: string, raw: string) {
  const stored = yield* loadRoom();
  // A message that does not decode has no id to answer to.
  const unreadable = (error: ProtocolError) =>
    Effect.succeed(Option.some(encodeRejection(stored, error)));
  return yield* decodeMessage(codecsFor(stored.definition).clientMessage)(raw).pipe(
    Effect.matchEffect({
      onFailure: unreadable,
      onSuccess: (message) => handleMessage(stored, playerId, message),
    }),
  );
});

export const disconnect = Effect.fn("disconnect")(function* (playerId: string) {
  const stored = yield* loadRoom();
  yield* applyInput(stored, { _tag: "Leave", playerId });
});

export const fireDueTimers = Effect.fn("fireDueTimers")(function* () {
  const now = yield* Clock.currentTimeMillis;
  let stored = yield* loadRoom();
  const due = dueTimers(stored.record.timers, now);
  for (const timer of due) {
    const remaining = stored.record.timers.filter((pending) => pending.id !== timer.id);
    const withoutTimer = { ...stored, record: { ...stored.record, timers: remaining } };
    stored = yield* applyInput(withoutTimer, timer.input).pipe(
      Effect.catchTag("Rejected", () => Effect.succeed(withoutTimer)),
    );
  }
  return due.length;
});

/** The room's phase (Lobby, Starting, Playing, Finished), or none before it has opened. */
export const currentPhase = Effect.fn("currentPhase")(function* () {
  const store = yield* RoomStore;
  const stored = yield* store.load();
  return Option.map(stored, (room) => room.record.room._tag);
});

export const getAdmission = Effect.fn("getAdmission")(function* (
  opening: RoomOpening,
  request: Omit<AdmissionRequest, "playerId">,
) {
  const stored = yield* openRoom(opening);
  const room = stored.record.room;
  const admission = admit(room, { ...request, playerId: undefined });
  return {
    allowed: admission._tag === "Admitted",
    ...(admission._tag === "Denied" ? { code: admission.code, message: admission.message } : {}),
    activePlayers: onlineSeats(room.seats).length,
    maxPlayers: request.maxPlayers,
    roomStatus: request.roomStatus,
    phase: room._tag,
  };
});
