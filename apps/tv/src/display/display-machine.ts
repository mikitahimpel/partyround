import { DisplayEvent } from "./display-event.ts";
import type { Seat } from "./display-model.ts";
import { DisplayState, isInRoom } from "./display-state.ts";

type EventOf<Tag extends DisplayEvent["_tag"]> = Extract<DisplayEvent, { readonly _tag: Tag }>;
type Seats = ReadonlyArray<Seat>;

const State = DisplayState.cases;
const canStartRound = DisplayState.isAnyOf(["Lobby", "Reveal", "Scoreboard"]);
const canFinishGame = DisplayState.isAnyOf(["Playing", "Reveal", "Scoreboard"]);
const isUnpaired = DisplayState.isAnyOf(["AwaitingCode", "Pairing", "PairingExpired"]);

function offerPairing(state: DisplayState, event: EventOf<"PairingOffered">): DisplayState {
  if (!isUnpaired(state)) {
    return state;
  }
  const { code, pairUrl, expiresAt } = event;
  return State.Pairing.make({ code, pairUrl, expiresAt });
}

function expirePairing(state: DisplayState): DisplayState {
  if (state._tag !== "Pairing") {
    return state;
  }
  return State.PairingExpired.make({});
}

function pair(state: DisplayState, event: EventOf<"Paired">): DisplayState {
  if (!isUnpaired(state)) {
    return state;
  }
  return State.Lobby.make({ session: { room: event.room, seats: event.seats } });
}

function withSeat(seats: Seats, seat: Seat): Seats {
  const others = seats.filter((existing) => existing.playerId !== seat.playerId);
  return [...others, seat];
}

function withoutPlayer(seats: Seats, playerId: string): Seats {
  return seats.filter((existing) => existing.playerId !== playerId);
}

function updateSeats(state: DisplayState, update: (seats: Seats) => Seats): DisplayState {
  if (!isInRoom(state)) {
    return state;
  }
  const session = { ...state.session, seats: update(state.session.seats) };
  return { ...state, session };
}

function startRound(state: DisplayState, event: EventOf<"RoundStarted">): DisplayState {
  if (!canStartRound(state)) {
    return state;
  }
  return State.Playing.make({ session: state.session, round: event.round, view: event.view });
}

function progressRound(state: DisplayState, event: EventOf<"RoundProgressed">): DisplayState {
  if (state._tag !== "Playing") {
    return state;
  }
  return State.Playing.make({ session: state.session, round: state.round, view: event.view });
}

function revealRound(state: DisplayState, event: EventOf<"RoundRevealed">): DisplayState {
  if (state._tag !== "Playing") {
    return state;
  }
  const { session, round } = state;
  return State.Reveal.make({ session, round, view: event.view, standings: event.standings });
}

function showStandings(state: DisplayState, event: EventOf<"StandingsShown">): DisplayState {
  if (state._tag !== "Reveal") {
    return state;
  }
  const { session, round } = state;
  return State.Scoreboard.make({ session, round, standings: event.standings });
}

function finishGame(state: DisplayState, event: EventOf<"GameFinished">): DisplayState {
  if (!canFinishGame(state)) {
    return state;
  }
  return State.Podium.make({ session: state.session, standings: event.standings });
}

function returnToLobby(state: DisplayState): DisplayState {
  if (state._tag !== "Podium") {
    return state;
  }
  return State.Lobby.make({ session: state.session });
}

/** Events that do not fit the current state leave it unchanged. */
export function transition(state: DisplayState, event: DisplayEvent): DisplayState {
  return DisplayEvent.match(event, {
    PairingOffered: (offered) => offerPairing(state, offered),
    PairingExpired: () => expirePairing(state),
    Paired: (paired) => pair(state, paired),
    Unpaired: () => State.AwaitingCode.make({}),
    PlayerJoined: ({ seat }) => updateSeats(state, (seats) => withSeat(seats, seat)),
    PlayerLeft: ({ playerId }) => updateSeats(state, (seats) => withoutPlayer(seats, playerId)),
    RoundStarted: (started) => startRound(state, started),
    RoundProgressed: (progressed) => progressRound(state, progressed),
    RoundRevealed: (revealed) => revealRound(state, revealed),
    StandingsShown: (shown) => showStandings(state, shown),
    GameFinished: (finished) => finishGame(state, finished),
    ReturnedToLobby: () => returnToLobby(state),
  });
}
