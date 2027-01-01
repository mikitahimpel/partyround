import { cancel, reject, step, type GameContext, type TimerCommand } from "@partyround/game-sdk";
import { BID_TIMER_ID } from "../rules";
import type { BoardAction } from "../schema/action";
import { BoardEvent } from "../schema/event";
import { BoardState, type Bid, type Bidding, type Gifting, type Table } from "../schema/state";
import { isContestant, isHosted, scoreOf, valueAt, type BoardTransition } from "./table";
import { startTyping } from "./typed-answer";

type Timers = ReadonlyArray<TimerCommand<BoardAction>>;

/**
 * The answer goes to one player alone: no buzzers, and a wrong answer ends the question. Without
 * a host they type it.
 */
const answerAlone = (
  state: Gifting | Bidding,
  responderId: string,
  stake: number,
  context: GameContext,
  events: ReadonlyArray<BoardEvent>,
  timers: Timers = [],
): BoardTransition => {
  const answer = {
    table: state.table,
    cell: state.cell,
    responderId,
    stake,
    solo: true,
    attempts: [],
  };
  if (!isHosted(state.table)) return startTyping(answer, context, events, timers);
  return step(BoardState.cases.Answering.make(answer), events, timers);
};

/** The player in control hands a gift cell to someone else, who must answer it. */
export const gift = (state: Gifting, to: string, context: GameContext): BoardTransition => {
  const from = state.table.chooserId;
  if (to === from) return reject("Invalid", "Hand the question to another player");
  if (!isContestant(state.table, to)) return reject("NotFound", "That player is not playing");
  const stake = valueAt(state.table, state.cell);
  return answerAlone(state, to, stake, context, [BoardEvent.cases.Gifted.make({ from, to })]);
};

/** A bid opens at the cell's value and goes up to everything the player has, if that is more. */
export const bidLimits = (table: Table, playerId: string, value: number) => ({
  minimum: value,
  maximum: Math.max(value, scoreOf(table, playerId)),
});

const rejectBidder = (state: Bidding, playerId: string) => {
  if (!isContestant(state.table, playerId)) return reject("NotSeated", "Only contestants bid");
  if (state.bids.some((bid) => bid.playerId === playerId)) {
    return reject("AlreadyDone", "You already bid");
  }
  return undefined;
};

// The highest bid wins and ties go to the earlier bid; if everyone passes, the player in
// control answers at the cell's value.
const winningBid = (state: Bidding): { readonly playerId: string; readonly stake: number } => {
  const placed = state.bids.flatMap((bid) =>
    bid.amount === null ? [] : [{ playerId: bid.playerId, stake: bid.amount }],
  );
  const best = placed.reduce<(typeof placed)[number] | undefined>(
    (leader, bid) => (leader === undefined || bid.stake > leader.stake ? bid : leader),
    undefined,
  );
  return best ?? { playerId: state.table.chooserId, stake: valueAt(state.table, state.cell) };
};

const settleBids = (
  state: Bidding,
  context: GameContext,
  events: ReadonlyArray<BoardEvent>,
  timers: Timers,
) => {
  const winner = winningBid(state);
  const won = BoardEvent.cases.BidWon.make(winner);
  return answerAlone(state, winner.playerId, winner.stake, context, [...events, won], timers);
};

const everyoneBid = (state: Bidding) =>
  state.table.order.every((playerId) => state.bids.some((bid) => bid.playerId === playerId));

const addBid = (state: Bidding, bid: Bid, context: GameContext): BoardTransition => {
  const bidding = BoardState.cases.Bidding.make({ ...state, bids: [...state.bids, bid] });
  const placed = BoardEvent.cases.BidPlaced.make({ playerId: bid.playerId });
  if (everyoneBid(bidding)) return settleBids(bidding, context, [placed], [cancel(BID_TIMER_ID)]);
  return step(bidding, [placed]);
};

export const placeBid = (
  state: Bidding,
  playerId: string,
  amount: number,
  context: GameContext,
): BoardTransition => {
  const rejection = rejectBidder(state, playerId);
  if (rejection !== undefined) return rejection;
  const limits = bidLimits(state.table, playerId, valueAt(state.table, state.cell));
  if (amount < limits.minimum || amount > limits.maximum) {
    return reject("Invalid", `Bid between ${limits.minimum} and ${limits.maximum}`);
  }
  return addBid(state, { playerId, amount }, context);
};

export const passBid = (
  state: Bidding,
  playerId: string,
  context: GameContext,
): BoardTransition => {
  const rejection = rejectBidder(state, playerId);
  if (rejection !== undefined) return rejection;
  return addBid(state, { playerId, amount: null }, context);
};

export const bidsClosed = (state: Bidding, at: number, context: GameContext): BoardTransition => {
  if (at !== state.closesAt) return reject("Invalid", "A stale bidding timer fired");
  return settleBids(state, context, [], []);
};
