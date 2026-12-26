import { step, type GameContext, type TimerCommand } from "@partyround/game-core";
import type { SignalAction } from "../schema/action";
import type { SignalEvent } from "../schema/event";
import type { Lock, Revealing, RoundOver, Sending } from "../schema/state";
import { rankStandings, addAwards, awardRound } from "./scoring";
import { isLastRound, targetWord } from "./deal";
import type { SignalTransition } from "./signal-transition";
import { startRound } from "./start-round";

export interface RoundEnding {
  readonly clues: ReadonlyArray<string>;
  readonly locks: ReadonlyArray<Lock>;
  readonly events: ReadonlyArray<SignalEvent>;
  readonly timers: ReadonlyArray<TimerCommand<SignalAction>>;
}

export const finishRound = (state: Sending | Revealing, ending: RoundEnding): SignalTransition => {
  const { table, round } = state;
  const awards = awardRound(table.order, round.senderId, ending.locks);
  const scores = addAwards(table.scores, awards);
  const roundOver: RoundOver = {
    _tag: "RoundOver",
    table: { ...table, scores },
    round,
    clues: ending.clues,
    locks: ending.locks,
    awards,
  };
  const ended: SignalEvent = {
    _tag: "RoundEnded",
    round: round.number,
    target: targetWord(round),
    awards,
  };
  return step(roundOver, [...ending.events, ended], ending.timers);
};

const endGame = (state: RoundOver): SignalTransition => {
  const standings = rankStandings(state.table.scores);
  const { deck, cycles } = state.table;
  return step({ _tag: "GameOver", deck, cycles, standings }, [{ _tag: "GameEnded", standings }]);
};

export const nextRound = (state: RoundOver, context: GameContext): SignalTransition => {
  if (isLastRound(state.table, state.round)) return endGame(state);
  return startRound(state.table, state.round.number + 1, context, []);
};
