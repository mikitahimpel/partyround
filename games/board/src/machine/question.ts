import {
  ANSWER_HOLD_MS,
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
  EARLY_PRESS_LOCKOUT_MS,
  OPEN_TIMER_ID,
  readingTimeFor,
} from "../rules";
import { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import {
  BoardState,
  type Answering,
  type Attempt,
  type Buzzing,
  type Cell,
  type Lockout,
  type Reading,
  type Table,
  type Unanswered,
} from "../schema/state";
import { addPoints, isContestant, questionAt, valueAt, type BoardTransition } from "./table";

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

const openBuzzers = (
  table: Table,
  cell: Cell,
  lockouts: ReadonlyArray<Lockout>,
  attempts: ReadonlyArray<Attempt>,
  context: GameContext,
  events: ReadonlyArray<BoardEvent> = [],
): BoardTransition => {
  const closesAt = context.now + BUZZ_WINDOW_MS;
  const close = BoardAction.cases.BuzzWindowClosed.make({ at: closesAt });
  return step(
    BoardState.cases.Buzzing.make({ table, cell, closesAt, lockouts, attempts }),
    [...events, BoardEvent.cases.BuzzersOpened.make({ closesAt })],
    [schedule(BUZZ_TIMER_ID, closesAt, close)],
  );
};

export const buzzersOpen = (state: Reading, at: number, context: GameContext): BoardTransition => {
  if (at !== state.opensAt) return reject("Invalid", "A stale reading timer fired");
  return openBuzzers(state.table, state.cell, state.lockouts, [], context);
};

const rejectBuzzer = (table: Table, playerId: string) => {
  if (playerId === table.hostId) return reject("NotYourTurn", "The host judges the answers");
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

const hasAttempted = (attempts: ReadonlyArray<Attempt>, playerId: string) =>
  attempts.some((attempt) => attempt.playerId === playerId);

const isLockedOut = (lockouts: ReadonlyArray<Lockout>, playerId: string, now: number) =>
  lockouts.some((lockout) => lockout.playerId === playerId && lockout.until > now);

/** The first press after the buzzers open answers aloud. */
export const buzz = (state: Buzzing, playerId: string, context: GameContext): BoardTransition => {
  const rejection = rejectBuzzer(state.table, playerId);
  if (rejection !== undefined) return rejection;
  if (hasAttempted(state.attempts, playerId)) {
    return reject("AlreadyDone", "You already answered this one");
  }
  if (isLockedOut(state.lockouts, playerId, context.now)) {
    return reject("Invalid", "You pressed too early; wait a moment");
  }
  const answering = BoardState.cases.Answering.make({
    table: state.table,
    cell: state.cell,
    responderId: playerId,
    stake: valueAt(state.table, state.cell),
    solo: false,
    attempts: state.attempts,
  });
  return step(answering, [BoardEvent.cases.Buzzed.make({ playerId })], [cancel(BUZZ_TIMER_ID)]);
};

export const buzzWindowClosed = (state: Buzzing, at: number): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale buzzer timer fired");
  const { table, cell, attempts } = state;
  return step(BoardState.cases.Unanswered.make({ table, cell, attempts }), [
    BoardEvent.cases.TimeUp.make({}),
  ]);
};

// Once shown, the cell joins the game's log, so players can look back at it later.
const logged = (table: Table, cell: Cell, attempts: ReadonlyArray<Attempt>): Table => ({
  ...table,
  log: [...(table.log ?? []), { round: table.round, cell, attempts }],
});

// The answer stays up for a while before the host can move on, so everyone can read it.
const revealed = (
  table: Table,
  cell: Cell,
  attempts: ReadonlyArray<Attempt>,
  events: ReadonlyArray<BoardEvent>,
  context: GameContext,
  timers: Timers = [],
): BoardTransition =>
  step(
    BoardState.cases.Revealed.make({
      table: logged(table, cell, attempts),
      cell,
      attempts,
      heldUntil: context.now + ANSWER_HOLD_MS,
    }),
    [...events, BoardEvent.cases.AnswerRevealed.make({ cell })],
    timers,
  );

const everyoneTried = (table: Table, attempts: ReadonlyArray<Attempt>) =>
  table.order.every((playerId) => hasAttempted(attempts, playerId));

const afterWrongAnswer = (
  table: Table,
  state: Answering,
  attempts: ReadonlyArray<Attempt>,
  judged: BoardEvent,
  context: GameContext,
): BoardTransition => {
  if (state.solo) return revealed(table, state.cell, attempts, [judged], context);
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
    const inControl = { ...scored, chooserId: playerId };
    return revealed(inControl, state.cell, attempts, [judged], context);
  }
  return afterWrongAnswer(scored, state, attempts, judged, context);
};

/** The host shows the answer: nobody got it, or the host moves on. */
export const reveal = (
  state: Reading | Buzzing | Unanswered,
  context: GameContext,
): BoardTransition => {
  const attempts = state._tag === "Reading" ? [] : state.attempts;
  return revealed(state.table, state.cell, attempts, [], context, [
    cancel(OPEN_TIMER_ID),
    cancel(BUZZ_TIMER_ID),
  ]);
};
