import {
  cancel,
  reject,
  schedule,
  step,
  type GameContext,
  type TimerCommand,
} from "@partyround/game-sdk";
import {
  BUZZ_TIMER_ID,
  BUZZ_WINDOW_MS,
  CONTINUE_TIMER_ID,
  EARLY_PRESS_LOCKOUT_MS,
  OPEN_TIMER_ID,
  readingTimeFor,
  REVEAL_HOLD_MS,
} from "../rules";
import { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import {
  BoardState,
  type AnswerVerdict,
  type Answering,
  type Attempt,
  type Buzzing,
  type Cell,
  type Lockout,
  type Reading,
  type Table,
  type Unanswered,
} from "../schema/state";
import {
  addPoints,
  isContestant,
  isHosted,
  questionAt,
  valueAt,
  type BoardTransition,
} from "./table";
import { startTyping } from "./typed-answer";

type Timers = ReadonlyArray<TimerCommand<BoardAction>>;

/** The question is on every screen; the buzzers stay shut while the host reads it out. */
export const startReading = (
  table: Table,
  cell: Cell,
  context: GameContext,
  events: ReadonlyArray<BoardEvent>,
): BoardTransition => {
  const opensAt = context.now + readingTimeFor(questionAt(table, cell)?.question ?? "");
  const open = BoardAction.cases.BuzzersOpen.make({ at: opensAt });
  return step(BoardState.cases.Reading.make({ table, cell, opensAt, lockouts: [] }), events, [
    schedule(OPEN_TIMER_ID, opensAt, open),
  ]);
};

export const openBuzzers = (
  table: Table,
  cell: Cell,
  lockouts: ReadonlyArray<Lockout>,
  attempts: ReadonlyArray<Attempt>,
  context: GameContext,
  events: ReadonlyArray<BoardEvent> = [],
  timers: Timers = [],
): BoardTransition => {
  const closesAt = context.now + BUZZ_WINDOW_MS;
  const close = BoardAction.cases.BuzzWindowClosed.make({ at: closesAt });
  return step(
    BoardState.cases.Buzzing.make({ table, cell, closesAt, lockouts, attempts }),
    [...events, BoardEvent.cases.BuzzersOpened.make({ closesAt })],
    [...timers, schedule(BUZZ_TIMER_ID, closesAt, close)],
  );
};

export const buzzersOpen = (state: Reading, at: number, context: GameContext): BoardTransition => {
  if (at !== state.opensAt) return reject("Invalid", "A stale reading timer fired");
  return openBuzzers(state.table, state.cell, state.lockouts, [], context);
};

const rejectBuzzer = (table: Table, playerId: string) => {
  if (isHosted(table) && playerId === table.hostId) {
    return reject("NotYourTurn", "The host judges the answers");
  }
  if (!isContestant(table, playerId)) return reject("NotSeated", "You joined mid-game");
  return undefined;
};

/** A press while the host is still reading shuts that player out for a moment. */
export const pressEarly = (
  state: Reading,
  playerId: string,
  context: GameContext,
): BoardTransition => {
  const rejection = rejectBuzzer(state.table, playerId);
  if (rejection !== undefined) return rejection;
  const until = context.now + EARLY_PRESS_LOCKOUT_MS;
  const others = state.lockouts.filter((lockout) => lockout.playerId !== playerId);
  const lockouts = [...others, { playerId, until }];
  return step(BoardState.cases.Reading.make({ ...state, lockouts }), [
    BoardEvent.cases.EarlyPress.make({ playerId, until }),
  ]);
};

export const hasAttempted = (attempts: ReadonlyArray<Attempt>, playerId: string) =>
  attempts.some((attempt) => attempt.playerId === playerId);

const isLockedOut = (lockouts: ReadonlyArray<Lockout>, playerId: string, now: number) =>
  lockouts.some((lockout) => lockout.playerId === playerId && lockout.until > now);

/** The first press after the buzzers open answers: aloud to a host, or typed without one. */
export const buzz = (state: Buzzing, playerId: string, context: GameContext): BoardTransition => {
  const rejection = rejectBuzzer(state.table, playerId);
  if (rejection !== undefined) return rejection;
  if (hasAttempted(state.attempts, playerId)) {
    return reject("AlreadyDone", "You already answered this one");
  }
  if (isLockedOut(state.lockouts, playerId, context.now)) {
    return reject("Invalid", "You pressed too early; wait a moment");
  }
  const answer = {
    table: state.table,
    cell: state.cell,
    responderId: playerId,
    stake: valueAt(state.table, state.cell),
    solo: false,
    attempts: state.attempts,
  };
  const buzzed = [BoardEvent.cases.Buzzed.make({ playerId })];
  if (!isHosted(state.table)) {
    return startTyping(answer, context, buzzed, [cancel(BUZZ_TIMER_ID)]);
  }
  const answering = BoardState.cases.Answering.make(answer);
  return step(answering, buzzed, [cancel(BUZZ_TIMER_ID)]);
};

// With nobody to press Reveal, a question nobody took shows its answer at once.
export const buzzWindowClosed = (
  state: Buzzing,
  at: number,
  context: GameContext,
): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale buzzer timer fired");
  const { table, cell, attempts } = state;
  const timeUp = [BoardEvent.cases.TimeUp.make({})];
  if (!isHosted(table)) return revealOnTable(table, cell, attempts, timeUp, context, []);
  return step(BoardState.cases.Unanswered.make({ table, cell, attempts }), timeUp);
};

/**
 * The answer shown in a game without a host: with the verdict, if there was one, until the
 * board comes back on its own.
 */
export const revealOnTable = (
  table: Table,
  cell: Cell,
  attempts: ReadonlyArray<Attempt>,
  events: ReadonlyArray<BoardEvent>,
  context: GameContext,
  timers: Timers,
  verdict?: AnswerVerdict,
): BoardTransition => {
  const holdsUntil = context.now + REVEAL_HOLD_MS;
  const held = BoardAction.cases.RevealHeld.make({ at: holdsUntil });
  const shown = BoardState.cases.Revealed.make({
    table,
    cell,
    attempts,
    holdsUntil,
    ...(verdict === undefined ? {} : { verdict }),
  });
  return step(
    shown,
    [...events, BoardEvent.cases.AnswerRevealed.make({ cell })],
    [...timers, schedule(CONTINUE_TIMER_ID, holdsUntil, held)],
  );
};

const revealed = (
  table: Table,
  cell: Cell,
  attempts: ReadonlyArray<Attempt>,
  events: ReadonlyArray<BoardEvent>,
  timers: Timers = [],
): BoardTransition =>
  step(
    BoardState.cases.Revealed.make({ table, cell, attempts }),
    [...events, BoardEvent.cases.AnswerRevealed.make({ cell })],
    timers,
  );

export const everyoneTried = (table: Table, attempts: ReadonlyArray<Attempt>) =>
  table.order.every((playerId) => hasAttempted(attempts, playerId));

const afterWrongAnswer = (
  table: Table,
  state: Answering,
  attempts: ReadonlyArray<Attempt>,
  judged: BoardEvent,
  context: GameContext,
): BoardTransition => {
  if (state.solo) return revealed(table, state.cell, attempts, [judged]);
  if (everyoneTried(table, attempts)) {
    const unanswered = BoardState.cases.Unanswered.make({ table, cell: state.cell, attempts });
    return step(unanswered, [judged]);
  }
  return openBuzzers(table, state.cell, [], attempts, context, [judged]);
};

/**
 * A right answer earns the stake and control of the board; a wrong one costs the stake and, on
 * a buzzer question, gives the others their turn.
 */
export const judge = (
  state: Answering,
  correct: boolean,
  context: GameContext,
): BoardTransition => {
  const points = correct ? state.stake : -state.stake;
  const playerId = state.responderId;
  const scored = addPoints(state.table, playerId, points);
  const attempts = [...state.attempts, { playerId, points }];
  const judged = BoardEvent.cases.Judged.make({ playerId, correct, points });
  if (correct) {
    return revealed({ ...scored, chooserId: playerId }, state.cell, attempts, [judged]);
  }
  return afterWrongAnswer(scored, state, attempts, judged, context);
};

/** The host shows the answer: nobody got it, or the host moves on. */
export const reveal = (state: Reading | Buzzing | Unanswered): BoardTransition => {
  const attempts = state._tag === "Reading" ? [] : state.attempts;
  return revealed(
    state.table,
    state.cell,
    attempts,
    [],
    [cancel(OPEN_TIMER_ID), cancel(BUZZ_TIMER_ID)],
  );
};
