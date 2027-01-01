import { describe, expect, it } from "vitest";
import { assertProperty, displayWireFor, wireKeys } from "@partyround/game-sdk/testing";
import { Board } from "./definition";
import type { BoardState } from "./schema/state";
import { bidding, buzzing, finalAnswers, finalJudging, revealed } from "./fixtures.test-support";
import { everyStateHolds, scripts } from "./scripts.test-support";

const RUNS = 40;

// Keys that carry a secret, and the phases in which the screen may show each.
const SECRET_KEYS: Readonly<Record<string, ReadonlyArray<BoardState["_tag"]>>> = {
  answer: ["Revealed", "GameOver"],
  ownBid: [],
  own: [],
  upcoming: [],
};

// The review holds only cells already shown (see project.test.ts), so its answers are checked
// there; here every other answer is.
const withoutReview = (wire: unknown): unknown =>
  JSON.parse(JSON.stringify(wire, (key, value) => (key === "review" ? undefined : value)));

const leaksNothing = (state: BoardState) => {
  const keys = wireKeys(withoutReview(displayWireFor(Board, state)));
  return Object.entries(SECRET_KEYS).every(
    ([key, allowed]) => allowed.includes(state._tag) || !keys.includes(key),
  );
};

describe("Board on a display", () => {
  // Random states would almost never pass a question set's checks, so they come from play.
  it("never sends an answer, a bid, a wager or a final answer early, in any state", async () => {
    await assertProperty(scripts, everyStateHolds(leaksNothing), { runs: RUNS });
  });

  it("sends the question but not its answer while the buzzers are open", () => {
    const keys = wireKeys(displayWireFor(Board, buzzing()));
    expect(keys).toContain("question");
    expect(keys).not.toContain("answer");
  });

  it("sends who bid but not how much", () => {
    const keys = wireKeys(displayWireFor(Board, bidding()));
    expect(keys).toContain("bidders");
    expect(keys).not.toContain("ownBid");
  });

  it("sends who answered the final but not what", () => {
    expect(wireKeys(displayWireFor(Board, finalAnswers()))).not.toContain("own");
    expect(wireKeys(displayWireFor(Board, finalJudging()))).not.toContain("upcoming");
  });

  it("sends the answer once it is revealed", () => {
    expect(wireKeys(displayWireFor(Board, revealed()))).toContain("answer");
  });
});
