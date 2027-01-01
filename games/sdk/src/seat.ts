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

// `Service` is the server answering a game's own request, such as the AI judge's verdict.
export const Actor = Schema.TaggedUnion({
  Player: { playerId: PlayerId, role: SeatRole },
  Timer: {},
  Service: {},
});
export type Actor = typeof Actor.Type;

export const isOnline = (seat: Seat) => seat.presence === "online";

export const onlineSeats = (seats: ReadonlyArray<Seat>) => seats.filter(isOnline);

export const findSeat = (seats: ReadonlyArray<Seat>, playerId: PlayerId) =>
  seats.find((seat) => seat.playerId === playerId);

export const isHost = (actor: Actor) => actor._tag === "Player" && actor.role === "host";

export const actingPlayerId = (actor: Actor) =>
  actor._tag === "Player" ? actor.playerId : undefined;

/** Whether the room's host plays like everyone else or only presents and judges. */
export const HostRole = Schema.Literals(["plays", "presents"]);
export type HostRole = typeof HostRole.Type;

/** Who a game counts as its players, and how many of them it needs to start. */
export interface Lineup {
  readonly minPlayers: number;
  readonly host: HostRole;
}

/** The seats that play: everyone online, less a host who only presents. */
export const playingSeats = (seats: ReadonlyArray<Seat>, host: HostRole) =>
  onlineSeats(seats).filter((seat) => host === "plays" || seat.role !== "host");
