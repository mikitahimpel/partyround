import { Match } from "effect";
import {
  actingPlayerId,
  isHost,
  reject,
  step,
  type GameContext,
  type Intent,
  type Transition,
} from "@partyround/game-core";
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
import { dealCards } from "./deal";
import type { WhoAmIAction, WhoAmIEvent, WhoAmIState } from "./schema";

type WhoAmITransition = Transition<WhoAmIState, WhoAmIEvent, WhoAmIAction>;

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
  const written: WhoAmIEvent = { _tag: "RoleWritten", author: playerId };
  if (!cards.every(isWritten)) return step({ ...state, cards }, [written]);
  const turn = firstTurn(cards);
  return step({ _tag: "Guessing", round: state.round, cards, turn }, [
    written,
    { _tag: "GuessingStarted", turn },
  ]);
};

const guess = (state: WhoAmIState, playerId: string, attempt: string): WhoAmITransition => {
  if (state._tag !== "Guessing") return reject("WrongPhase", "Guessing has not started");
  const card = cardHeldBy(state.cards, playerId);
  if (!card || card.secret._tag !== "Written") return reject("NotFound", "No role to guess");
  if (card.position !== state.turn) return reject("NotYourTurn", "Not your turn");
  const { name } = card.secret;
  if (normalizeName(name) !== normalizeName(attempt)) {
    return step(state, [{ _tag: "GuessMissed", playerId }]);
  }
  const cards = replaceCard(state.cards, { ...card, secret: { _tag: "Guessed", name } });
  const guessed: WhoAmIEvent = { _tag: "RoleGuessed", playerId, name };
  if (unguessedCards(cards).length === 0) {
    return step({ _tag: "RoundOver", round: state.round, cards }, [
      guessed,
      { _tag: "RoundEnded", round: state.round },
    ]);
  }
  const turn = nextTurn(cards, state.turn);
  return step({ ...state, cards, turn }, [guessed, { _tag: "TurnPassed", turn }]);
};

const nextRound = (state: WhoAmIState, context: GameContext): WhoAmITransition => {
  if (state._tag !== "RoundOver") return reject("WrongPhase", "The round is still running");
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
    Guess: ({ guess: attempt }) => guess(state, playerId, attempt),
    NextRound: () =>
      isHost(intent.actor)
        ? nextRound(state, context)
        : reject("NotHost", "Only the host starts the next round"),
  });
};

