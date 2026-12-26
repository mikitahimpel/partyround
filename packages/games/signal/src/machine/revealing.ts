import { cancel, reject, schedule, step, type GameContext } from "@partyround/game-core";
import { CLUE_TIMER_ID, CLUE_WINDOW_MS } from "../rules";
import type { ClueTimedOut } from "../schema/action";
import type { SignalEvent } from "../schema/event";
import type { ClueStage, Lock, Revealing } from "../schema/state";
import { finishRound } from "./round-over";
import type { SignalTransition } from "./signal-transition";

const LAST_CLUE = 3;
const NEXT_CLUE = { 1: 2, 2: 3 } as const;

const hasLocked = (locks: ReadonlyArray<Lock>, playerId: string) =>
  locks.some((lock) => lock.playerId === playerId);

const connectedGuessers = (state: Revealing, players: ReadonlyArray<string>) =>
  state.table.order.filter(
    (playerId) => playerId !== state.round.senderId && players.includes(playerId),
  );

const everyGuesserLocked = (state: Revealing, players: ReadonlyArray<string>) =>
  connectedGuessers(state, players).every((playerId) => hasLocked(state.locks, playerId));

const endEarly = (state: Revealing, events: ReadonlyArray<SignalEvent>) =>
  finishRound(state, {
    clues: state.clues,
    locks: state.locks,
    events,
    timers: [cancel(CLUE_TIMER_ID)],
  });

const rejectLock = (state: Revealing, playerId: string) => {
  if (playerId === state.round.senderId) return reject("NotYourTurn", "The Sender cannot lock");
  if (!state.table.order.includes(playerId)) return reject("NotSeated", "You joined mid-game");
  if (hasLocked(state.locks, playerId)) return reject("AlreadyDone", "You already locked");
  return undefined;
};

export const lockCandidate = (
  state: Revealing,
  playerId: string,
  candidateIndex: number,
  context: GameContext,
): SignalTransition => {
  const rejection = rejectLock(state, playerId);
  if (rejection !== undefined) return rejection;
  const lock: Lock = {
    playerId,
    candidateIndex,
    afterClue: state.shown,
    correct: candidateIndex === state.round.targetIndex,
  };
  const locked: Revealing = { ...state, locks: [...state.locks, lock] };
  const events: ReadonlyArray<SignalEvent> = [{ _tag: "Locked", playerId, afterClue: state.shown }];
  if (everyGuesserLocked(locked, context.players)) return endEarly(locked, events);
  return step(locked, events);
};

const isCurrentTimer = (state: Revealing, timeout: ClueTimedOut) =>
  timeout.round === state.round.number && timeout.shown === state.shown;

const revealNext = (state: Revealing, shown: ClueStage, context: GameContext): SignalTransition => {
  const nextClueAt = context.now + CLUE_WINDOW_MS;
  const round = state.round.number;
  const revealed: SignalEvent = {
    _tag: "ClueRevealed",
    round,
    shown,
    clue: state.clues[shown - 1] ?? "",
  };
  return step(
    { ...state, shown, nextClueAt },
    [revealed],
    [schedule(CLUE_TIMER_ID, nextClueAt, { _tag: "ClueTimedOut", round, shown })],
  );
};

export const clueTimedOut = (
  state: Revealing,
  timeout: ClueTimedOut,
  context: GameContext,
): SignalTransition => {
  if (!isCurrentTimer(state, timeout)) return reject("Invalid", "A stale clue timer fired");
  if (state.shown === LAST_CLUE) {
    return finishRound(state, { clues: state.clues, locks: state.locks, events: [], timers: [] });
  }
  return revealNext(state, NEXT_CLUE[state.shown], context);
};
