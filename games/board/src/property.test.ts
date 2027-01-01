import { Arbitrary, Equal, Result, Schema } from "effect";
import { describe, it } from "vitest";
import { assertProperty } from "@partyround/game-sdk/testing";
import { Board } from "./definition";
import { BoardState, type Table } from "./schema/state";
import { CONTESTANTS, PLAYERS } from "./fixtures.test-support";
import { everyStateHolds, hostlessSetup, playHostless, scripts } from "./scripts.test-support";
import { BoardView } from "./view/view-schema";

const RUNS = 60;
// Two rounds of 25 cells, each a few moves, then the final: well under this many.
const MAX_HOSTLESS_STEPS = 2_000;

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

// Only contestants score, once each; a host who presents never does.
const scoresBelongToContestants = (state: BoardState) => {
  const table = tableOf(state);
  if (table === undefined) return true;
  const scored = table.scores.map((score) => score.playerId);
  const hostPresents = table.hosted !== false;
  return (
    scored.length === table.order.length &&
    scored.every((playerId) => table.order.includes(playerId)) &&
    !(hostPresents && scored.includes(table.hostId))
  );
};

// The player in control is always a contestant, so the board never waits on the host.
const controlStaysWithContestants = (state: BoardState) => {
  const table = tableOf(state);
  return table === undefined || table.order.includes(table.chooserId);
};

// Voters judge a close call against the answer; nobody else sees it before the reveal.
const votersOf = (state: BoardState): ReadonlyArray<string> => {
  if (state._tag === "Voting") return state.voters;
  if (state._tag === "FinalJudging") return state.ballot?.voters ?? [];
  return [];
};

// With a host only they see the answer; without one nobody does but the voters.
const answerStaysWithHost = (state: BoardState) => {
  if (state._tag === "Revealed" || state._tag === "GameOver") return true;
  const hostless = tableOf(state)?.hosted === false;
  const viewers = hostless ? PLAYERS : CONTESTANTS;
  const voters = votersOf(state);
  const views = [
    Board.projectDisplay(state),
    ...viewers
      .filter((player) => !voters.includes(player))
      .map((player) => Board.projectPlayer(state, player)),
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

  it("keeps them without a host too", async () => {
    await assertProperty(scripts, everyStateHolds(holdsInvariants, hostlessSetup), {
      runs: RUNS,
    });
  });

  it("always plays a game without a host to its end, whatever the verdicts", async () => {
    const verdicts = Arbitrary.array(Arbitrary.schema(Schema.Boolean), {
      minLength: 1,
      maxLength: 12,
    });
    await assertProperty(
      verdicts,
      (calls) => playHostless(calls, MAX_HOSTLESS_STEPS)._tag === "GameOver",
      { runs: RUNS },
    );
  });
});
