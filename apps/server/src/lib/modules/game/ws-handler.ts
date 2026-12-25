import { Clock, Effect, Option, Schema } from "effect";
import {
  admit,
  decodeMessage,
  dueTimers,
  emptyRoom,
  onlineSeats,
  playerInput,
  type AdmissionRequest,
  type ClientMessage,
  type ProtocolError,
  type Rejected,
  type RoomInput,
  type RoomState,
} from "@partyround/game-core";
import { gameFor } from "@partyround/games";
import type { GameModeId, RoomSettings } from "@partyround/schema";
import { codecsFor } from "./game-codecs";
import { applyInput, encodeRejection, encodeSnapshot } from "./room-apply";
import { AdmissionDenied, RoomNotOpened } from "./room-errors";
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

const openRoom = Effect.fn("openRoom")(function* (opening: RoomOpening) {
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
  return { _tag: message.command._tag, playerId };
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
});

const handleMessage = Effect.fn("handleMessage")(function* (
  stored: StoredRoom,
  playerId: string,
  raw: string,
) {
  const message = yield* decodeMessage(codecsFor(stored.definition).clientMessage)(raw);
  yield* applyInput(stored, toInput(stored.record.room, playerId, message));
});

export const receive = Effect.fn("receive")(function* (playerId: string, raw: string) {
  const stored = yield* loadRoom();
  const replyWith = (error: Rejected | ProtocolError) =>
    Effect.succeed(Option.some(encodeRejection(stored, error)));
  return yield* handleMessage(stored, playerId, raw).pipe(
    Effect.as(Option.none<string>()),
    Effect.catchTags({ Rejected: replyWith, ProtocolError: replyWith }),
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

export const snapshotFor = Effect.fn("snapshotFor")(function* (playerId: string, ownerId: string) {
  const stored = yield* loadRoom();
  const seated = onlineSeats(stored.record.room.seats).some((seat) => seat.playerId === playerId);
  if (!seated && playerId !== ownerId) return Option.none<string>();
  return Option.some(encodeSnapshot(stored, playerId));
});
