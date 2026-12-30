import { Data, Schema } from "effect";
import type { RoomStatus } from "@partyround/schema";
import { findSeat, onlineSeats, type Seat } from "../seat";
import type { RoomState } from "./room-state";

const JOINABLE_ROOM_STATUSES: ReadonlyArray<RoomStatus> = ["created", "open"];
const CLOSED_ROOM_STATUSES: ReadonlyArray<RoomStatus> = ["completed", "archived"];
// The room owner always has a seat, so guests share what is left of maxPlayers.
const OWNER_SEATS = 1;

export const AdmissionCode = Schema.Literals([
  "ROOM_NOT_ACCEPTING_PLAYERS",
  "ROOM_FULL",
  "GAME_NOT_WAITING",
]);
export type AdmissionCode = typeof AdmissionCode.Type;

export type Admission = Data.TaggedEnum<{
  Admitted: {};
  Denied: { readonly code: AdmissionCode; readonly message: string };
}>;

export const Admission = Data.taggedEnum<Admission>();

export interface AdmissionRequest {
  readonly playerId: string | undefined;
  readonly ownerId: string;
  readonly roomStatus: RoomStatus;
  readonly maxPlayers: number;
}

const admitted = Admission.Admitted();

const denied = (code: AdmissionCode, message: string): Admission =>
  Admission.Denied({ code, message });

const guestsOnline = (seats: ReadonlyArray<Seat>, ownerId: string) =>
  onlineSeats(seats).filter((seat) => seat.playerId !== ownerId).length;

const isFull = (seats: ReadonlyArray<Seat>, request: AdmissionRequest) => {
  if (request.playerId === request.ownerId) return false;
  const guestCapacity = Math.max(0, request.maxPlayers - OWNER_SEATS);
  return guestsOnline(seats, request.ownerId) >= guestCapacity;
};

// A finished game can still be resumed by the host, so its players keep their way back in.
const admitReturning = <Game>(state: RoomState<Game>, request: AdmissionRequest) => {
  if (CLOSED_ROOM_STATUSES.includes(request.roomStatus))
    return denied("ROOM_NOT_ACCEPTING_PLAYERS", "Room is not accepting players");
  if (isFull(state.seats, request)) return denied("ROOM_FULL", "Room is full");
  return admitted;
};

const admitNewcomer = <Game>(state: RoomState<Game>, request: AdmissionRequest) => {
  if (!JOINABLE_ROOM_STATUSES.includes(request.roomStatus)) {
    return denied("ROOM_NOT_ACCEPTING_PLAYERS", "Room is not accepting players");
  }
  if (isFull(state.seats, request)) return denied("ROOM_FULL", "Room is full");
  if (state._tag !== "Lobby") return denied("GAME_NOT_WAITING", "The game has already started");
  return admitted;
};

export const admit = <Game>(state: RoomState<Game>, request: AdmissionRequest): Admission => {
  const seat = request.playerId === undefined ? undefined : findSeat(state.seats, request.playerId);
  if (seat?.presence === "online") return admitted;
  if (seat) return admitReturning(state, request);
  return admitNewcomer(state, request);
};
