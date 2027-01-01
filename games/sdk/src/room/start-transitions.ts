import type { GameDefinition } from "../game-definition";
import { reject } from "../rejection";
import { findSeat, onlineSeats, playingSeats, type Lineup, type Seat } from "../seat";
import { cancel, schedule } from "../timer";
import { RoomEvent } from "./room-event";
import { RoomInput } from "./room-input";
import { RoomState } from "./room-state";
import { roomStep, type RoomContext, type RoomTransition } from "./room-step";

export const START_COUNTDOWN_MS = 3000;
export const COUNTDOWN_TIMER_ID = "room:countdown";

const allReady = (seats: ReadonlyArray<Seat>) => seats.every((seat) => seat.readiness === "ready");

export const cancelCountdown = <Game, Action, Event>(
  seats: ReadonlyArray<Seat>,
  events: ReadonlyArray<RoomEvent<Event>>,
): RoomTransition<Game, Action, Event> =>
  roomStep(
    RoomState.Lobby({ seats }),
    [...events, RoomEvent.CountdownCancelled()],
    [cancel(COUNTDOWN_TIMER_ID)],
  );

export const start = <Game, Action, Event>(
  state: RoomState<Game>,
  playerId: string,
  lineup: Lineup,
  now: number,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Lobby") return reject("WrongPhase", "The game has already started");
  if (findSeat(state.seats, playerId)?.role !== "host") {
    return reject("NotHost", "Only the host can start the game");
  }
  const players = playingSeats(state.seats, lineup.host);
  if (players.length < lineup.minPlayers) {
    return reject("NotEnoughPlayers", "Not enough players");
  }
  if (!allReady(players)) return reject("PlayersNotReady", "Not every player is ready");
  const startsAt = now + START_COUNTDOWN_MS;
  return roomStep(
    RoomState.Starting({ seats: state.seats, startsAt }),
    [RoomEvent.CountdownStarted({ startsAt })],
    [schedule(COUNTDOWN_TIMER_ID, startsAt, RoomInput.Countdown())],
  );
};

export const beginGame = <Config, Game, Action, Event>(
  definition: GameDefinition<string, Config, Game, Action, Event, unknown, unknown>,
  state: RoomState<Game>,
  context: RoomContext<Config>,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Starting") return reject("WrongPhase", "No countdown is running");
  if (playingSeats(state.seats, definition.host).length < definition.minPlayers) {
    return cancelCountdown(state.seats, []);
  }
  // The game gets everyone online, a presenting host too, and gives each their part.
  const game = definition.initial(context.config, {
    now: context.now,
    seed: context.seed,
    players: onlineSeats(state.seats).map((seat) => seat.playerId),
  });
  return roomStep(RoomState.Playing({ seats: state.seats, game }), [RoomEvent.GameStarted()]);
};

export const finish = <Game, Action, Event>(
  state: RoomState<Game>,
  playerId: string,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Playing") return reject("WrongPhase", "No game is being played");
  if (findSeat(state.seats, playerId)?.role !== "host") {
    return reject("NotHost", "Only the host can end the game");
  }
  return roomStep(RoomState.Finished({ seats: state.seats, game: state.game }), [
    RoomEvent.GameFinished(),
  ]);
};

/**
 * After the game the host steps through its questions on the big screens, and back to the
 * results with null. Phones read the review at their own pace; only the screens follow this.
 */
export const review = <Game, Action, Event>(
  state: RoomState<Game>,
  playerId: string,
  index: number | null,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Finished") return reject("WrongPhase", "The game has not ended");
  if (findSeat(state.seats, playerId)?.role !== "host") {
    return reject("NotHost", "Only the host steps through the review");
  }
  const { review: _shown, ...finished } = state;
  return roomStep(index === null ? finished : { ...finished, review: index });
};

// The game is kept whole when it ends, so the host can take back an End pressed by mistake for as
// long as the room lives. The host shifts the timers that were pending forward by the pause.
export const resume = <Game, Action, Event>(
  state: RoomState<Game>,
  playerId: string,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Finished") return reject("WrongPhase", "The game has not ended");
  if (findSeat(state.seats, playerId)?.role !== "host") {
    return reject("NotHost", "Only the host can resume the game");
  }
  return roomStep(RoomState.Playing({ seats: state.seats, game: state.game }), [
    RoomEvent.GameResumed(),
  ]);
};
