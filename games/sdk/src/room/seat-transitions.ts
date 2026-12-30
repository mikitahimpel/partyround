import { reject } from "../rejection";
import { findSeat, playingSeats, type Lineup, type Seat, type SeatRole } from "../seat";
import type { RoomEvent } from "./room-event";
import { withSeats, type RoomState } from "./room-state";
import { roomStep, type RoomTransition } from "./room-step";
import { cancelCountdown } from "./start-transitions";

interface JoinRequest {
  readonly playerId: string;
  readonly name: string;
  readonly role: SeatRole;
}

const newSeat = (request: JoinRequest): Seat => ({
  playerId: request.playerId,
  name: request.name,
  role: request.role,
  presence: "online",
  readiness: "waiting",
});

const replaceSeat = (seats: ReadonlyArray<Seat>, seat: Seat) =>
  seats.map((current) => (current.playerId === seat.playerId ? seat : current));

export const join = <Game, Action, Event>(
  state: RoomState<Game>,
  request: JoinRequest,
): RoomTransition<Game, Action, Event> => {
  const joined: RoomEvent<Event> = {
    _tag: "PlayerJoined",
    playerId: request.playerId,
    name: request.name,
  };
  const existing = findSeat(state.seats, request.playerId);
  if (existing) {
    // A reload or a language switch reconnects the player: they come back as ready as they left.
    const rejoined: Seat = { ...existing, name: request.name, presence: "online" };
    return roomStep(withSeats(state, replaceSeat(state.seats, rejoined)), [joined]);
  }
  if (state._tag !== "Lobby") return reject("WrongPhase", "New players can only join the lobby");
  return roomStep(withSeats(state, [...state.seats, newSeat(request)]), [joined]);
};

export const leave = <Game, Action, Event>(
  state: RoomState<Game>,
  playerId: string,
  lineup: Lineup,
): RoomTransition<Game, Action, Event> => {
  const seat = findSeat(state.seats, playerId);
  if (!seat) return reject("NotSeated", "Player has no seat in this room");
  const seats = replaceSeat(state.seats, { ...seat, presence: "offline" });
  const left: RoomEvent<Event> = { _tag: "PlayerLeft", playerId };
  const tooFewToStart =
    state._tag === "Starting" && playingSeats(seats, lineup.host).length < lineup.minPlayers;
  if (tooFewToStart) return cancelCountdown(seats, [left]);
  return roomStep(withSeats(state, seats), [left]);
};

export const markReady = <Game, Action, Event>(
  state: RoomState<Game>,
  playerId: string,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Lobby") return reject("WrongPhase", "Players get ready in the lobby");
  const seat = findSeat(state.seats, playerId);
  if (!seat) return reject("NotSeated", "Player has no seat in this room");
  const seats = replaceSeat(state.seats, { ...seat, readiness: "ready" });
  return roomStep(withSeats(state, seats), [{ _tag: "PlayerReady", playerId }]);
};

export const markWaiting = <Game, Action, Event>(
  state: RoomState<Game>,
  playerId: string,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Lobby") return reject("WrongPhase", "Players get ready in the lobby");
  const seat = findSeat(state.seats, playerId);
  if (!seat) return reject("NotSeated", "Player has no seat in this room");
  const seats = replaceSeat(state.seats, { ...seat, readiness: "waiting" });
  return roomStep(withSeats(state, seats), [{ _tag: "PlayerUnready", playerId }]);
};
