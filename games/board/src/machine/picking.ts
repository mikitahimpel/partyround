import { reject, schedule, step, type GameContext } from "@partyround/game-sdk";
import { BID_TIMER_ID, BID_WINDOW_MS } from "../rules";
import { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import { BoardState, type Cell, type Picking, type Revealed, type Table } from "../schema/state";
import { startFinal } from "./final";
import { startReading } from "./question";
import {
  fewestPointsFirst,
  isBoardCleared,
  isPlayed,
  questionAt,
  valueAt,
  type BoardTransition,
} from "./table";

const SECOND_ROUND = 2;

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

const lowestScorer = (table: Table) =>
  fewestPointsFirst(table.scores)[0]?.playerId ?? table.chooserId;

// The second round opens with the player furthest behind in control.
const nextRound = (table: Table, context: GameContext): BoardTransition => {
  if (table.round === SECOND_ROUND) return startFinal(table, context);
  const chooserId = lowestScorer(table);
  const next: Table = { ...table, round: SECOND_ROUND, played: [], chooserId };
  return step(BoardState.cases.Picking.make({ table: next }), [
    BoardEvent.cases.RoundStarted.make({ round: SECOND_ROUND, chooserId }),
  ]);
};

/** The host ends the round early, as a show ends a round when its time is up. */
export const endRound = (state: Picking, context: GameContext): BoardTransition =>
  nextRound(state.table, context);

export const continueGame = (state: Revealed, context: GameContext): BoardTransition => {
  if (isBoardCleared(state.table)) return nextRound(state.table, context);
  return step(BoardState.cases.Picking.make({ table: state.table }));
};
