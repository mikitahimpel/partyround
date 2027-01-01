import { Result } from "effect";
import { describe, expect, it } from "vitest";
import {
  ANSWER_TIMER_ID,
  CONTINUE_TIMER_ID,
  JUDGE_TIMER_ID,
  REVEAL_HOLD_MS,
  valueOf,
} from "../rules";
import { BoardAction } from "../schema/action";
import type { BoardState } from "../schema/state";
import {
  act,
  apply,
  applyAs,
  applyOk,
  checking,
  CLOCK,
  CONTESTANTS,
  expectPhase,
  GIFT,
  HOST,
  hostlessBuzzing,
  hostlessPicking,
  judgedOk,
  NOW,
  outcomeOf,
  PLAIN,
  PLAIN_ANSWER,
  SERVICE,
  tickOk,
  typing,
  UNMATCHED,
  voting,
} from "../fixtures.test-support";
import { matchesAnswer, normalizeAnswer } from "./answer-match";
import { finalOf, questionAt } from "./table";

const { cases } = BoardAction;
const [ana = "", ben = "", cleo = ""] = CONTESTANTS;
const STAKE = valueOf(1, PLAIN.row);

const pointsOf = (state: BoardState, playerId: string) =>
  "table" in state
    ? state.table.scores.find((score) => score.playerId === playerId)?.points
    : undefined;

const timerIds = (result: ReturnType<typeof apply>) =>
  Result.isSuccess(result) ? result.success.timers.map((timer) => timer.id) : [];

describe("Matching a typed answer", () => {
  it("folds case, «ё», punctuation and a leading article", () => {
    expect(normalizeAnswer("  The Beatles!")).toBe("beatles");
    expect(normalizeAnswer("Ёлка")).toBe("елка");
    expect(matchesAnswer("a fridge", "A fridge")).toBe(true);
    expect(matchesAnswer("Da Vinci", "Leonardo da Vinci", ["Da Vinci"])).toBe(true);
    expect(matchesAnswer("", "A fridge")).toBe(false);
    expect(matchesAnswer("Cold box", "A fridge")).toBe(false);
  });
});

describe("Beginning without a host", () => {
  it("seats the creator as a player who may buzz", () => {
    const state = hostlessPicking();
    expect(state.table.hosted).toBe(false);
    expect(state.table.order).toContain(HOST);
    const buzzing = hostlessBuzzing();
    expect(expectPhase(applyOk(buzzing, HOST, act.buzz), "Typing").responderId).toBe(HOST);
  });

  it("refuses the host's judging moves", () => {
    expect(outcomeOf(apply(typing(), HOST, act.judge(true)))).toBe("WrongPhase");
    expect(outcomeOf(apply(hostlessBuzzing(), HOST, act.reveal))).toBe("WrongPhase");
  });
});

describe("Typing the answer", () => {
  it("gives the buzzer to the first press and starts the answer clock", () => {
    const result = apply(hostlessBuzzing(), ana, act.buzz);
    expect(timerIds(result)).toContain(ANSWER_TIMER_ID);
    const state = expectPhase(Result.getOrThrow(result).state, "Typing");
    expect(state).toMatchObject({ responderId: ana, stake: STAKE, solo: false });
  });

  it("takes the answer from the responder only", () => {
    expect(outcomeOf(apply(typing(ana), ben, act.submit(PLAIN_ANSWER)))).toBe("NotYourTurn");
  });

  it("settles a match at once: the stake, the board and the verdict", () => {
    const result = apply(typing(ana), ana, act.submit("fridge"));
    const shown = expectPhase(Result.getOrThrow(result).state, "Revealed");
    expect(shown.verdict).toEqual({
      playerId: ana,
      response: "fridge",
      correct: true,
      by: "match",
    });
    expect(pointsOf(shown, ana)).toBe(STAKE);
    expect(shown.table.chooserId).toBe(ana);
    expect(shown.holdsUntil).toBe(NOW + REVEAL_HOLD_MS);
    expect(timerIds(result)).toContain(CONTINUE_TIMER_ID);
  });

  it("counts an unsent answer as wrong and lets the others buzz", () => {
    const state = typing(ana);
    const reopened = tickOk(state, cases.AnswerClosed.make({ at: state.closesAt }));
    expect(expectPhase(reopened, "Buzzing").attempts).toEqual([{ playerId: ana, points: -STAKE }]);
    expect(outcomeOf(apply(reopened, ana, act.buzz))).toBe("AlreadyDone");
  });

  it("refuses a stale answer clock", () => {
    const state = typing(ana);
    expect(outcomeOf(applyAs(state, CLOCK, cases.AnswerClosed.make({ at: 1 })))).toBe("Invalid");
  });
});

describe("The AI judge", () => {
  it("is asked about an answer that does not match, with the question and its answer", () => {
    const result = apply(typing(ana), ana, act.submit(UNMATCHED));
    const step = Result.getOrThrow(result);
    const state = expectPhase(step.state, "Checking");
    expect(step.requests).toEqual([
      expect.objectContaining({
        id: state.requestId,
        answer: PLAIN_ANSWER,
        response: UNMATCHED,
        locale: "en",
      }),
    ]);
    expect(timerIds(result)).toContain(JUDGE_TIMER_ID);
  });

  it("settles on yes or no", () => {
    const right = expectPhase(judgedOk(checking(ana), "yes"), "Revealed");
    expect(right.verdict).toMatchObject({ correct: true, by: "ai" });
    const wrong = expectPhase(judgedOk(checking(ana), "no"), "Buzzing");
    expect(pointsOf(wrong, ana)).toBe(-STAKE);
  });

  it("is heard only from the server, and only about the answer it was asked", () => {
    const state = checking(ana);
    expect(outcomeOf(applyAs(state, CLOCK, act.judged(state.requestId, "yes")))).toBe("Invalid");
    expect(outcomeOf(apply(state, HOST, act.judged(state.requestId, "yes")))).toBe("Invalid");
    expect(outcomeOf(applyAs(state, SERVICE, act.judged("other", "yes")))).toBe("Invalid");
  });

  it("hands the answer to the vote when unsure or out of time", () => {
    expect(voting(ana)._tag).toBe("Voting");
    const state = checking(ana);
    const late = tickOk(state, cases.JudgeTimedOut.make({ at: state.closesAt }));
    expect(expectPhase(late, "Voting").voters).toEqual([HOST, ben, cleo]);
  });
});

describe("The vote", () => {
  const voteAll = (state: BoardState, ballots: ReadonlyArray<readonly [string, boolean]>) =>
    ballots.reduce(
      (current, [player, accept]) => applyOk(current, player, act.vote(accept)),
      state,
    );

  it("lets every other player vote once", () => {
    const state = voting(ana);
    expect(outcomeOf(apply(state, ana, act.vote(true)))).toBe("NotYourTurn");
    const once = applyOk(state, ben, act.vote(true));
    expect(outcomeOf(apply(once, ben, act.vote(false)))).toBe("AlreadyDone");
  });

  it("rejects the answer on a strict majority of no", () => {
    const settled = voteAll(voting(ana), [
      [HOST, false],
      [ben, false],
      [cleo, true],
    ]);
    const reopened = expectPhase(settled, "Buzzing");
    expect(pointsOf(reopened, ana)).toBe(-STAKE);
  });

  it("keeps the answer on a tie or an empty vote", () => {
    const tied = voteAll(voting(ana), [
      [HOST, false],
      [ben, true],
    ]);
    const stillOpen = expectPhase(tied, "Voting");
    const closed = tickOk(stillOpen, cases.VotesClosed.make({ at: stillOpen.closesAt }));
    expect(expectPhase(closed, "Revealed").verdict).toMatchObject({
      correct: true,
      by: "vote",
      tally: { accept: 1, reject: 1 },
    });
    const empty = voting(ana);
    const unanimousSilence = tickOk(empty, cases.VotesClosed.make({ at: empty.closesAt }));
    expect(expectPhase(unanimousSilence, "Revealed").verdict?.correct).toBe(true);
  });
});

describe("Moving on without a host", () => {
  it("shows the answer when nobody buzzes, then brings the board back", () => {
    const state = hostlessBuzzing();
    const shown = tickOk(state, cases.BuzzWindowClosed.make({ at: state.closesAt }));
    const revealed = expectPhase(shown, "Revealed");
    expect(revealed.verdict).toBeUndefined();
    const back = tickOk(revealed, cases.RevealHeld.make({ at: revealed.holdsUntil ?? 0 }));
    expect(back._tag).toBe("Picking");
    expect(outcomeOf(apply(revealed, HOST, act.continue))).toBe("WrongPhase");
  });

  it("has the gift's receiver type the answer alone", () => {
    const gifting = expectPhase(applyOk(hostlessPicking(), HOST, act.pick(GIFT)), "Gifting");
    const [receiver = ""] = gifting.table.order.filter((id) => id !== gifting.table.chooserId);
    const typed = expectPhase(applyOk(gifting, HOST, act.gift(receiver)), "Typing");
    expect(typed).toMatchObject({ responderId: receiver, solo: true });
    const wrong = applyOk(typed, receiver, act.submit(""));
    expect(expectPhase(wrong, "Revealed").verdict).toMatchObject({ correct: false });
  });
});

describe("The final without a host", () => {
  // One question answered right by typing, back to the board.
  const scoreTyped = (state: BoardState, cell: { theme: number; row: number }, player: string) => {
    const read = expectPhase(applyOk(state, HOST, act.pick(cell)), "Reading");
    const open = tickOk(read, cases.BuzzersOpen.make({ at: read.opensAt }));
    const typed = expectPhase(applyOk(open, player, act.buzz), "Typing");
    const answer = questionAt(typed.table, typed.cell)?.answer ?? "";
    const shown = expectPhase(applyOk(typed, player, act.submit(answer)), "Revealed");
    return tickOk(shown, cases.RevealHeld.make({ at: shown.holdsUntil ?? 0 }));
  };

  const finalJudging = () => {
    let state: BoardState = hostlessPicking();
    state = scoreTyped(state, { theme: 1, row: 4 }, ana);
    state = scoreTyped(state, { theme: 1, row: 1 }, ben);
    state = applyOk(applyOk(state, HOST, act.endRound), HOST, act.endRound);
    state = applyOk(applyOk(state, ana, act.wager(100)), ben, act.wager(100));
    const final = finalOf(expectPhase(state, "FinalAnswers").table);
    state = applyOk(state, ana, act.answerFinal(final.answer));
    return Result.getOrThrow(apply(state, ben, act.answerFinal(UNMATCHED)));
  };

  it("settles a match at once and asks the judge about the rest", () => {
    const step = finalJudging();
    const judging = expectPhase(step.state, "FinalJudging");
    expect(judging.verdicts).toMatchObject([{ playerId: ana, correct: true }]);
    expect(step.requests).toMatchObject([{ id: `final:${ben}`, response: UNMATCHED }]);
  });

  it("puts an unsure answer to the vote and ends the game on the verdict", () => {
    const judging = finalJudging().state;
    const voting = applyAs(judging, SERVICE, act.judged(`final:${ben}`, "unsure"));
    const ballot = expectPhase(Result.getOrThrow(voting).state, "FinalJudging");
    expect(ballot.ballot?.voters).toEqual([HOST, ana, cleo]);
    let state: BoardState = ballot;
    for (const voter of [HOST, ana, cleo]) state = applyOk(state, voter, act.vote(false));
    const over = expectPhase(state, "GameOver");
    expect(over.final?.verdicts.map((verdict) => verdict.correct)).toEqual([true, false]);
  });
});
