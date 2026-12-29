import { Equal, Result, Schema } from "effect";
import { describe, it } from "vitest";
import { assertProperty } from "@partyround/game-sdk/testing";
import { Board } from "./definition";
import { BoardState, type Table } from "./schema/state";
import { CONTESTANTS, PLAYERS } from "./fixtures.test-support";
import { everyStateHolds, scripts } from "./scripts.test-support";
import { BoardView } from "./view/view-schema";

const RUNS = 60;

const roundTrips = (state: BoardState) => {
  const encoded = Schema.encodeSync(BoardState)(state);
  return Equal.equals(Schema.decodeUnknownSync(BoardState)(encoded), state);
};

const viewsEncode = (state: BoardState) =>
  [Board.projectDisplay(state), ...PLAYERS.map((player) => Board.projectPlayer(state, player))]
    .map((view) => Schema.encodeUnknownResult(BoardView)(view))
    .every(Result.isSuccess);

const tableOf = (state: BoardState): Table | undefined =>
  "table" in state ? state.table : undefined;

// Only contestants score, once each, and the host never does.
const scoresBelongToContestants = (state: BoardState) => {
  const table = tableOf(state);
  if (table === undefined) return true;
  const scored = table.scores.map((score) => score.playerId);
  return (
    scored.length === table.order.length &&
    scored.every((playerId) => table.order.includes(playerId)) &&
    !scored.includes(table.hostId)
  );
};

// The player in control is always a contestant, so the board never waits on the host.
const controlStaysWithContestants = (state: BoardState) => {
  const table = tableOf(state);
  return table === undefined || table.order.includes(table.chooserId);
};

const answerStaysWithHost = (state: BoardState) => {
  if (state._tag === "Revealed" || state._tag === "GameOver") return true;
  const views = [
    Board.projectDisplay(state),
    ...CONTESTANTS.map((player) => Board.projectPlayer(state, player)),
  ];
  return views.every((view) => !("answer" in view));
};

const holdsInvariants = (state: BoardState) =>
  roundTrips(state) &&
  viewsEncode(state) &&
  scoresBelongToContestants(state) &&
  controlStaysWithContestants(state) &&
  answerStaysWithHost(state);

describe("Board properties", () => {
  it("keeps its invariants over any sequence of actions and timers", async () => {
    await assertProperty(scripts, everyStateHolds(holdsInvariants), { runs: RUNS });
  });
});
