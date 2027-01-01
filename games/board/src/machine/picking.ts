import { Result } from "effect";
import { reject, schedule, step, type GameContext } from "@partyround/game-sdk";
import { BID_TIMER_ID, BID_WINDOW_MS } from "../rules";
import { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import { BoardState, type Cell, type Picking, type Revealed, type Table } from "../schema/state";
import { endGame, startFinal } from "./final";
import { startReading } from "./question";
import {
  fewestPointsFirst,
  isBoardCleared,
  isLastRound,
  isHosted,
  isPlayed,
  openCells,
  questionAt,
  valueAt,
  type BoardTransition,
} from "./table";

/** The player in control picks; the host may pick for them, say when they drop out. */
export const mayPick = (table: { readonly chooserId: string }, playerId: string, isHost: boolean) =>
  isHost || playerId === table.chooserId;

const openBidding = (table: Table, cell: Cell, context: GameContext) => {
  const closesAt = context.now + BID_WINDOW_MS;
  return {
    state: BoardState.cases.Bidding.make({ table, cell, bids: [], closesAt }),
    timers: [schedule(BID_TIMER_ID, closesAt, BoardAction.cases.BidsClosed.make({ at: closesAt }))],
  };
};

export const pickCell = (state: Picking, cell: Cell, context: GameContext): BoardTransition => {
  const question = questionAt(state.table, cell);
  if (question === undefined) return reject("NotFound", "There is no question there");
  if (isPlayed(state.table, cell)) return reject("AlreadyDone", "That question was played");
  const table: Table = { ...state.table, played: [...state.table.played, cell] };
  const special = question.special ?? null;
  const picked = BoardEvent.cases.CellPicked.make({ cell, value: valueAt(table, cell), special });
  if (special === "gift") return step(BoardState.cases.Gifting.make({ table, cell }), [picked]);
  if (special === "bid") {
    const bidding = openBidding(table, cell, context);
    return step(bidding.state, [picked], bidding.timers);
  }
  return startReading(table, cell, context, [picked]);
};

const withEventsFirst = (
  events: ReadonlyArray<BoardEvent>,
  transition: BoardTransition,
): BoardTransition =>
  Result.map(transition, (next) => ({ ...next, events: [...events, ...next.events] }));

// A pick among one cell is no choice: the last question of the round opens by itself, in the
// name of the player in control, who still decides a gift or a bid on it.
export const offerBoard = (
  table: Table,
  events: ReadonlyArray<BoardEvent>,
  context: GameContext,
): BoardTransition => {
  const picking = BoardState.cases.Picking.make({ table });
  const left = openCells(table);
  const [only] = left;
  if (left.length !== 1 || only === undefined) return step(picking, events);
  return withEventsFirst(events, pickCell(picking, only, context));
};

const lowestScorer = (table: Table) =>
  fewestPointsFirst(table.scores)[0]?.playerId ?? table.chooserId;

const afterLastRound = (table: Table, context: GameContext): BoardTransition =>
  table.set.final === undefined ? endGame(table, null, []) : startFinal(table, context);

// Each later round opens with the player furthest behind in control.
const nextRound = (table: Table, context: GameContext): BoardTransition => {
  if (isLastRound(table)) return afterLastRound(table, context);
  const chooserId = lowestScorer(table);
  const round = table.round + 1;
  const next: Table = { ...table, round, played: [], chooserId };
  return offerBoard(next, [BoardEvent.cases.RoundStarted.make({ round, chooserId })], context);
};

/** The host ends the round early, as a show ends a round when its time is up. */
export const endRound = (state: Picking, context: GameContext): BoardTransition =>
  nextRound(state.table, context);

/** Without a host the answer shows for a moment, then the board comes back by itself. */
export const revealHeld = (state: Revealed, at: number, context: GameContext): BoardTransition => {
  if (isHosted(state.table)) return reject("WrongPhase", "The host moves the game on");
  if (at !== state.holdsUntil) return reject("Invalid", "A stale reveal timer fired");
  return continueGame(state, context);
};

export const continueGame = (state: Revealed, context: GameContext): BoardTransition => {
  if (isBoardCleared(state.table)) return nextRound(state.table, context);
  return offerBoard(state.table, [], context);
};
