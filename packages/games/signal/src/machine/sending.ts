import { cancel, reject, schedule, step, type GameContext } from "@partyround/game-core";
import { CLUE_TIMER_ID, CLUE_WINDOW_MS, SEND_TIMER_ID } from "../rules";
import type { SendClues } from "../schema/action";
import type { SignalEvent } from "../schema/event";
import type { Revealing, Sending } from "../schema/state";
import { finishRound } from "./round-over";
import type { SignalTransition } from "./signal-transition";

const FIRST_CLUE = 1;

const hasRepeatedPick = (picks: SendClues["picks"]) => new Set(picks).size !== picks.length;

export const sendClues = (
  state: Sending,
  playerId: string,
  picks: SendClues["picks"],
  context: GameContext,
): SignalTransition => {
  const { round } = state;
  if (playerId !== round.senderId) return reject("NotYourTurn", "Only the Sender picks clues");
  if (hasRepeatedPick(picks)) return reject("Invalid", "Pick three different clues");
  const clues = picks.map((pick) => round.grid[pick] ?? "");
  const nextClueAt = context.now + CLUE_WINDOW_MS;
  const revealing: Revealing = {
    _tag: "Revealing",
    table: state.table,
    round,
    clues,
    shown: FIRST_CLUE,
    locks: [],
    nextClueAt,
  };
  const revealed: SignalEvent = {
    _tag: "ClueRevealed",
    round: round.number,
    shown: FIRST_CLUE,
    clue: clues[0] ?? "",
  };
  return step(
    revealing,
    [revealed],
    [
      cancel(SEND_TIMER_ID),
      schedule(CLUE_TIMER_ID, nextClueAt, {
        _tag: "ClueTimedOut",
        round: round.number,
        shown: FIRST_CLUE,
      }),
    ],
  );
};

export const sendTimedOut = (state: Sending, roundNumber: number): SignalTransition => {
  if (roundNumber !== state.round.number) return reject("Invalid", "A stale send timer fired");
  return finishRound(state, {
    clues: [],
    locks: [],
    events: [{ _tag: "SendMissed", round: roundNumber }],
    timers: [],
  });
};
