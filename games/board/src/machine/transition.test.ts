import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { ANSWER_HOLD_MS } from "@partyround/game-sdk";
import { BoardAction } from "../schema/action";
import type { BoardState } from "../schema/state";
import { builtInSet } from "../sets";
import {
  act,
  answering,
  apply,
  applyAs,
  bidding,
  buzzing,
  CLOCK,
  expectPhase,
  finalAnswers,
  finalJudging,
  finalWagers,
  gameOver,
  gifting,
  HOST,
  NOW,
  outcomeOf,
  picking,
  PLAIN,
  reading,
  revealed,
  setup,
  unanswered,
} from "../fixtures.test-support";

type Phase = BoardState["_tag"];
type ActionTag = BoardAction["_tag"];

const phases: Record<Phase, () => BoardState> = {
  Setup: setup,
  Picking: picking,
  Gifting: gifting,
  Bidding: bidding,
  Reading: () => reading(),
  Buzzing: () => buzzing(),
  Answering: () => answering(),
  Unanswered: unanswered,
  Revealed: revealed,
  FinalWagers: finalWagers,
  FinalAnswers: finalAnswers,
  FinalJudging: finalJudging,
  GameOver: gameOver,
};

const { cases } = BoardAction;

// Each action is sent by the actor that may send it in its own phase; deadlines are matched to
// the state at hand below, so only the phase decides the outcome.
const actions: Record<ActionTag, { readonly by: string; readonly action: BoardAction }> = {
  PickSet: { by: HOST, action: cases.PickSet.make({ set: builtInSet("ru") }) },
  Begin: { by: HOST, action: act.begin },
  PickCell: { by: HOST, action: act.pick({ theme: 4, row: 4 }) },
  Gift: { by: HOST, action: act.gift("cleo") },
  Buzz: { by: "cleo", action: act.buzz },
  PlaceBid: { by: "cleo", action: act.bid(500) },
  PassBid: { by: "cleo", action: act.passBid },
  Wager: { by: "ben", action: act.wager(0) },
  AnswerFinal: { by: "ben", action: act.answerFinal("Bell") },
  Judge: { by: HOST, action: act.judge(true) },
  Reveal: { by: HOST, action: act.reveal },
  Continue: { by: HOST, action: act.continue },
  EndRound: { by: HOST, action: act.endRound },
  JudgeFinal: { by: HOST, action: act.judgeFinal(true) },
  PlayAgain: { by: HOST, action: act.playAgain },
  BuzzersOpen: { by: "clock", action: cases.BuzzersOpen.make({ at: 0 }) },
  BuzzWindowClosed: { by: "clock", action: cases.BuzzWindowClosed.make({ at: 0 }) },
  BidsClosed: { by: "clock", action: cases.BidsClosed.make({ at: 0 }) },
  WagersClosed: { by: "clock", action: cases.WagersClosed.make({ at: 0 }) },
  FinalAnswersClosed: { by: "clock", action: cases.FinalAnswersClosed.make({ at: 0 }) },
};

const deadlineOf = (state: BoardState): number => {
  if (state._tag === "Reading") return state.opensAt;
  if ("closesAt" in state) return state.closesAt;
  return 0;
};

const withDeadline = (action: BoardAction, state: BoardState): BoardAction =>
  "at" in action ? { ...action, at: deadlineOf(state) } : action;

// The phase in which each action is accepted; Buzz is also an early press while reading, and
// Reveal skips a question that is being read, is open to the buzzers, or ran out of time.
const acceptedIn: Record<ActionTag, ReadonlyArray<Phase>> = {
  PickSet: ["Setup"],
  Begin: ["Setup"],
  PickCell: ["Picking"],
  Gift: ["Gifting"],
  Buzz: ["Reading", "Buzzing"],
  PlaceBid: ["Bidding"],
  PassBid: ["Bidding"],
  Wager: ["FinalWagers"],
  AnswerFinal: ["FinalAnswers"],
  Judge: ["Answering"],
  Reveal: ["Reading", "Buzzing", "Unanswered"],
  Continue: ["Revealed"],
  EndRound: ["Picking"],
  JudgeFinal: ["FinalJudging"],
  PlayAgain: ["GameOver"],
  BuzzersOpen: ["Reading"],
  BuzzWindowClosed: ["Buzzing"],
  BidsClosed: ["Bidding"],
  WagersClosed: ["FinalWagers"],
  FinalAnswersClosed: ["FinalAnswers"],
};

const pairs = (Object.keys(phases) as Array<Phase>).flatMap((phase) =>
  (Object.keys(actions) as Array<ActionTag>).map((tag) => [phase, tag] as const),
);

describe("Board phase × action table", () => {
  it.each(pairs)("in %s, %s", (phase, tag) => {
    const state = phases[phase]();
    const { by, action } = actions[tag];
    const sent = withDeadline(action, state);
    const result = by === "clock" ? applyAs(state, CLOCK, sent) : apply(state, by, sent);
    const expected = acceptedIn[tag].includes(phase) ? "Accepted" : "WrongPhase";
    expect(outcomeOf(result)).toBe(expected);
  });
});

describe("Board roles", () => {
  it("lets only the host run the game", () => {
    expect(outcomeOf(apply(setup(), "ana", act.begin))).toBe("NotHost");
    expect(outcomeOf(apply(answering(), "ana", act.judge(true)))).toBe("NotHost");
    expect(outcomeOf(apply(revealed(), "ben", act.continue))).toBe("NotHost");
    expect(outcomeOf(apply(buzzing(), "ben", act.reveal))).toBe("NotHost");
  });

  it("lets only the clock close a window", () => {
    const state = reading();
    const early = apply(state, HOST, BoardAction.cases.BuzzersOpen.make({ at: state.opensAt }));
    expect(outcomeOf(early)).toBe("Invalid");
  });

  it("refuses a stale timer", () => {
    const stale = applyAs(reading(), CLOCK, BoardAction.cases.BuzzersOpen.make({ at: 1 }));
    expect(outcomeOf(stale)).toBe("Invalid");
  });

  it("keeps the host off the buzzers", () => {
    expect(outcomeOf(apply(buzzing(), HOST, act.buzz))).toBe("NotYourTurn");
  });

  it("refuses a player who joined mid-game", () => {
    expect(outcomeOf(apply(buzzing(), "dan", act.buzz))).toBe("NotSeated");
  });

  it("keeps a revealed answer up for the hold, unless the host holds the button down", () => {
    const shown = expectPhase(revealed(), "Revealed");
    expect(shown.heldUntil).toBe(NOW + ANSWER_HOLD_MS);
    const justBefore = { now: NOW + ANSWER_HOLD_MS - 1 };
    expect(outcomeOf(apply(shown, HOST, act.waitOn, justBefore))).toBe("Invalid");
    expect(outcomeOf(apply(shown, HOST, act.waitOn, { now: NOW + ANSWER_HOLD_MS }))).toBe(
      "Accepted",
    );
    expect(outcomeOf(apply(shown, HOST, act.continue))).toBe("Accepted");
  });

  it("moves on at once from a game saved before answers were held", () => {
    const { heldUntil: _heldUntil, ...saved } = expectPhase(revealed(), "Revealed");
    expect(outcomeOf(apply(saved, HOST, act.waitOn))).toBe("Accepted");
  });

  it("refuses to pick a cell twice", () => {
    const back = Result.getOrThrow(apply(revealed(), HOST, act.continue)).state;
    expect(outcomeOf(apply(back, HOST, act.pick(PLAIN)))).toBe("AlreadyDone");
  });
});
