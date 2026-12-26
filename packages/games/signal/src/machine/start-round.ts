import { schedule, step, type GameContext } from "@partyround/game-core";
import { SEND_TIMER_ID, SEND_WINDOW_MS } from "../rules";
import type { SignalEvent } from "../schema/event";
import type { Table } from "../schema/state";
import { dealRound } from "./deal";
import type { SignalTransition } from "./signal-transition";

export const startRound = (
  table: Table,
  roundNumber: number,
  context: GameContext,
  events: ReadonlyArray<SignalEvent>,
): SignalTransition => {
  const round = dealRound(table, roundNumber, context.seed);
  const deadline = context.now + SEND_WINDOW_MS;
  const started: SignalEvent = {
    _tag: "RoundStarted",
    round: roundNumber,
    senderId: round.senderId,
    deadline,
  };
  return step(
    { _tag: "Sending", table, round, deadline },
    [...events, started],
    [schedule(SEND_TIMER_ID, deadline, { _tag: "SendTimedOut", round: roundNumber })],
  );
};
