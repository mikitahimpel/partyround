import { Match } from "effect";
import {
  actingPlayerId,
  isHost,
  isTooSoon,
  RESULTS_HOLD_MS,
  reject,
  step,
  type Actor,
  type GameContext,
  type Intent,
  type Transition,
} from "@partyround/game-sdk";
import {
  cardHeldBy,
  cardWrittenBy,
  firstTurn,
  isWritten,
  nextTurn,
  normalizeName,
  replaceCard,
  unguessedCards,
} from "./cards";
import { dealCards, dealRoles as dealPackRoles } from "./deal";
import type { Card, DealtRole, LastGuess, WhoAmIAction, WhoAmIEvent, WhoAmIState } from "./schema";

type WhoAmITransition = Transition<WhoAmIState, WhoAmIEvent, WhoAmIAction>;
type Guessing = Extract<WhoAmIState, { _tag: "Guessing" }>;

export const MIN_PLAYERS = 2;

export const startRound = (round: number, context: GameContext): WhoAmIState => ({
  _tag: "Writing",
  round,
  cards: dealCards(context.players, context.seed),
});

const writeRole = (state: WhoAmIState, playerId: string, name: string): WhoAmITransition => {
  if (state._tag !== "Writing") return reject("WrongPhase", "Roles are written before guessing");
  const card = cardWrittenBy(state.cards, playerId);
  if (!card) return reject("NotFound", "You have no card to write this round");
  const cards = replaceCard(state.cards, { ...card, secret: { _tag: "Written", name } });
  return toGuessing(state, cards, [{ _tag: "RoleWritten", author: playerId }]);
};

const toGuessing = (
  state: Extract<WhoAmIState, { _tag: "Writing" }>,
  cards: WhoAmIState["cards"],
  events: ReadonlyArray<WhoAmIEvent>,
): WhoAmITransition => {
  if (!cards.every(isWritten)) return step({ ...state, cards }, events);
  const turn = firstTurn(cards);
  return step({ _tag: "Guessing", round: state.round, cards, turn }, [
    ...events,
    { _tag: "GuessingStarted", turn },
  ]);
};

// A prepared pack fills every blank card at once; players with a written card keep theirs.
const dealRoles = (
  state: WhoAmIState,
  actor: Actor,
  roles: ReadonlyArray<DealtRole>,
  context: GameContext,
): WhoAmITransition => {
  if (state._tag !== "Writing") return reject("WrongPhase", "Roles are dealt before guessing");
  if (!isHost(actor)) return reject("NotHost", "Only the host deals roles");
  const cards = dealPackRoles(state.cards, roles, context.seed);
  const dealt = cards.filter((card, index) => card !== state.cards[index]).length;
  return toGuessing(state, cards, [{ _tag: "RolesDealt", count: dealt }]);
};

const guess = (
  state: WhoAmIState,
  playerId: string,
  attempt: string,
  context: GameContext,
): WhoAmITransition => {
  if (state._tag !== "Guessing") return reject("WrongPhase", "Guessing has not started");
  const card = cardHeldBy(state.cards, playerId);
  if (!card || card.secret._tag !== "Written") return reject("NotFound", "No role to guess");
  if (card.position !== state.turn) return reject("NotYourTurn", "Not your turn");
  const { name } = card.secret;
  const number = (state.lastGuess?.number ?? 0) + 1;
  if (normalizeName(name) !== normalizeName(attempt)) {
    const lastGuess = { number, playerId, guess: attempt, isRight: false };
    return passTurn(state, state.cards, lastGuess, { _tag: "GuessMissed", playerId });
  }
  const secret = { ...card.secret, _tag: "Guessed" as const };
  const cards = replaceCard(state.cards, { ...card, secret });
  const lastGuess = { number, playerId, guess: attempt, isRight: true };
  const guessed: WhoAmIEvent = { _tag: "RoleGuessed", playerId, name };
  if (unguessedCards(cards).length === 0) {
    const heldUntil = context.now + RESULTS_HOLD_MS;
    return step({ _tag: "RoundOver", round: state.round, cards, lastGuess, heldUntil }, [
      guessed,
      { _tag: "RoundEnded", round: state.round },
    ]);
  }
  return passTurn(state, cards, lastGuess, guessed);
};

// Right or wrong, a guess ends the turn; the last player left keeps guessing until they get it.
const passTurn = (
  state: Guessing,
  cards: ReadonlyArray<Card>,
  lastGuess: LastGuess,
  outcome: WhoAmIEvent,
): WhoAmITransition => {
  const turn = nextTurn(cards, state.turn);
  return step({ ...state, cards, turn, lastGuess }, [outcome, { _tag: "TurnPassed", turn }]);
};

const STILL_SHOWN = "Players are still reading the results; hold the button to move on now";

const nextRound = (
  state: WhoAmIState,
  early: boolean | undefined,
  context: GameContext,
): WhoAmITransition => {
  if (state._tag !== "RoundOver") return reject("WrongPhase", "The round is still running");
  if (isTooSoon(state.heldUntil, early, context.now)) return reject("Invalid", STILL_SHOWN);
  if (context.players.length < MIN_PLAYERS) return reject("NotEnoughPlayers", "Not enough players");
  const round = state.round + 1;
  return step(startRound(round, context), [{ _tag: "RoundStarted", round }]);
};

export const transition = (
  state: WhoAmIState,
  intent: Intent<WhoAmIAction>,
  context: GameContext,
): WhoAmITransition => {
  const playerId = actingPlayerId(intent.actor);
  if (playerId === undefined) return reject("Invalid", "Who Am I has no timed actions");
  return Match.valueTags(intent.action, {
    WriteRole: ({ name }) => writeRole(state, playerId, name),
    DealRoles: ({ roles }) => dealRoles(state, intent.actor, roles, context),
    Guess: ({ guess: attempt }) => guess(state, playerId, attempt, context),
    NextRound: ({ early }) =>
      isHost(intent.actor)
        ? nextRound(state, early, context)
        : reject("NotHost", "Only the host starts the next round"),
  });
};
