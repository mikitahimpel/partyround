import { Schema } from "effect";

export const PlayerId = Schema.String;
export type PlayerId = typeof PlayerId.Type;

export const SeatRole = Schema.Literals(["host", "guest"]);
export type SeatRole = typeof SeatRole.Type;

export const Presence = Schema.Literals(["online", "offline"]);
export type Presence = typeof Presence.Type;

export const Readiness = Schema.Literals(["waiting", "ready"]);
export type Readiness = typeof Readiness.Type;

export const Seat = Schema.Struct({
  playerId: PlayerId,
  name: Schema.String,
  role: SeatRole,
  presence: Presence,
  readiness: Readiness,
});
export type Seat = typeof Seat.Type;

export const Actor = Schema.TaggedUnion({
  Player: { playerId: PlayerId, role: SeatRole },
  Timer: {},
});
export type Actor = typeof Actor.Type;

export const isOnline = (seat: Seat) => seat.presence === "online";

export const onlineSeats = (seats: ReadonlyArray<Seat>) => seats.filter(isOnline);

export const findSeat = (seats: ReadonlyArray<Seat>, playerId: PlayerId) =>
  seats.find((seat) => seat.playerId === playerId);

export const isHost = (actor: Actor) => actor._tag === "Player" && actor.role === "host";

export const actingPlayerId = (actor: Actor) =>
  actor._tag === "Player" ? actor.playerId : undefined;
