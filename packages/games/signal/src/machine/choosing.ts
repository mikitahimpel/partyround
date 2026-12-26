import { reject, step, type GameContext } from "@partyround/game-core";
import { builtInDeck } from "../decks";
import { DEFAULT_CYCLES, MAX_PLAYERS, MIN_PLAYERS } from "../rules";
import type { SignalConfig } from "../schema/config";
import { summarizeDeck, type Deck } from "../schema/deck";
import type { Choosing, GameOver, SignalState, Table } from "../schema/state";
import { totalRounds } from "./deal";
import { zeroScores } from "./scoring";
import type { SignalTransition } from "./signal-transition";
import { startRound } from "./start-round";

const FIRST_ROUND = 1;
const DEFAULT_LOCALE = "en";

export const initialState = (config: SignalConfig): SignalState => ({
  _tag: "Choosing",
  deck: builtInDeck(config.locale ?? DEFAULT_LOCALE),
  cycles: config.cycles ?? DEFAULT_CYCLES,
});

export const pickDeck = (state: Choosing, deck: Deck): SignalTransition =>
  step({ ...state, deck }, [{ _tag: "DeckPicked", deck: summarizeDeck(deck) }]);

export const setCycles = (state: Choosing, cycles: number): SignalTransition =>
  step({ ...state, cycles }, [{ _tag: "CyclesSet", cycles }]);

const rejectPlayerCount = (players: ReadonlyArray<string>) => {
  if (players.length < MIN_PLAYERS) return reject("NotEnoughPlayers", "Signal needs 3 players");
  if (players.length > MAX_PLAYERS) return reject("Invalid", "Signal takes at most 12 players");
  return undefined;
};

export const begin = (state: Choosing, context: GameContext): SignalTransition => {
  const rejection = rejectPlayerCount(context.players);
  if (rejection !== undefined) return rejection;
  const table: Table = {
    deck: state.deck,
    order: context.players,
    cycles: state.cycles,
    scores: zeroScores(context.players),
  };
  return startRound(table, FIRST_ROUND, context, [
    { _tag: "GameBegan", totalRounds: totalRounds(table) },
  ]);
};

export const playAgain = (state: GameOver): SignalTransition =>
  step({ _tag: "Choosing", deck: state.deck, cycles: state.cycles }, [{ _tag: "GameReset" }]);
