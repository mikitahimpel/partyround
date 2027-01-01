import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { BID_TIMER_ID, EARLY_PRESS_LOCKOUT_MS, OPEN_TIMER_ID, valueOf } from "../rules";
import { BoardAction } from "../schema/action";
import type { BoardState } from "../schema/state";
import {
  act,
  answering,
  apply,
  applyAs,
  applyOk,
  bidding,
  buzzing,
  chooserOf,
  CLOCK,
  CONTESTANTS,
  expectPhase,
  finalAnswers,
  finalJudging,
  finalWagers,
  gameOver,
  gifting,
  HOST,
  NOW,
  outcomeOf,
  othersThan,
  picking,
  PLAIN,
  reading,
  scoreOn,
  setup,
  tickOk,
} from "../fixtures.test-support";

const pointsOf = (
  state: {
    readonly table: {
      readonly scores: ReadonlyArray<{ readonly playerId: string; readonly points: number }>;
    };
  },
  playerId: string,
) => state.table.scores.find((score) => score.playerId === playerId)?.points;

const PLAIN_VALUE = valueOf(1, PLAIN.row);

describe("Starting the board", () => {
  it("seats everyone but the host and gives the first pick to one of them", () => {
    const state = picking();
    expect(state.table.order).toEqual(CONTESTANTS);
    expect(state.table.hostId).toBe(HOST);
    expect(CONTESTANTS).toContain(state.table.chooserId);
    expect(state.table.scores.every((score) => score.points === 0)).toBe(true);
  });

  it("draws the first pick from the seed", () => {
    const chooser = (seed: number) => chooserOf(applyOk(setup(), HOST, act.begin, { seed }));
    const drawn = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(chooser));
    expect(drawn.size).toBeGreaterThan(1);
  });

  it("needs two players besides the host, and takes at most eight", () => {
    const tooFew = apply(setup(), HOST, act.begin, { players: [HOST, "ana"] });
    expect(outcomeOf(tooFew)).toBe("NotEnoughPlayers");
    const nine = Array.from({ length: 9 }, (_, index) => `p${index}`);
    const tooMany = apply(setup(), HOST, act.begin, { players: [HOST, ...nine] });
    expect(outcomeOf(tooMany)).toBe("Invalid");
  });
});

describe("Picking", () => {
  it("lets the player in control or the host pick, nobody else", () => {
    const state = picking();
    const [other = ""] = othersThan(state.table.chooserId);
    expect(outcomeOf(apply(state, other, act.pick(PLAIN)))).toBe("NotYourTurn");
    expect(outcomeOf(apply(state, state.table.chooserId, act.pick(PLAIN)))).toBe("Accepted");
    expect(outcomeOf(apply(state, HOST, act.pick(PLAIN)))).toBe("Accepted");
  });

  it("shows the question and opens the buzzers after a reading pause", () => {
    const result = Result.getOrThrow(apply(picking(), HOST, act.pick(PLAIN)));
    const state = expectPhase(result.state, "Reading");
    expect(state.opensAt).toBeGreaterThan(NOW);
    expect(result.timers).toEqual([
      { _tag: "Schedule", id: OPEN_TIMER_ID, at: state.opensAt, input: expect.anything() },
    ]);
    expect(state.table.played).toEqual([PLAIN]);
  });
});

describe("Buzzers", () => {
  it("locks out a player who presses while the question is read", () => {
    const state = expectPhase(applyOk(reading(), "ana", act.buzz), "Reading");
    expect(state.lockouts).toEqual([{ playerId: "ana", until: NOW + EARLY_PRESS_LOCKOUT_MS }]);
    const open = tickOk(state, BoardAction.cases.BuzzersOpen.make({ at: state.opensAt }));
    const stillLocked = apply(open, "ana", act.buzz, { now: NOW + EARLY_PRESS_LOCKOUT_MS - 1 });
    expect(outcomeOf(stillLocked)).toBe("Invalid");
    const later = apply(open, "ana", act.buzz, { now: NOW + EARLY_PRESS_LOCKOUT_MS });
    expect(outcomeOf(later)).toBe("Accepted");
  });

  it("gives the question to the first press", () => {
    const state = answering("ben");
    expect(state.responderId).toBe("ben");
    expect(state.stake).toBe(PLAIN_VALUE);
    expect(state.solo).toBe(false);
  });

  it("adds the value and gives control for a right answer", () => {
    const state = expectPhase(applyOk(answering("ben"), HOST, act.judge(true)), "Revealed");
    expect(pointsOf(state, "ben")).toBe(PLAIN_VALUE);
    expect(state.table.chooserId).toBe("ben");
  });

  it("takes the value off and reopens the buzzers to the others for a wrong answer", () => {
    const state = expectPhase(applyOk(answering("ben"), HOST, act.judge(false)), "Buzzing");
    expect(pointsOf(state, "ben")).toBe(-PLAIN_VALUE);
    expect(outcomeOf(apply(state, "ben", act.buzz))).toBe("AlreadyDone");
    expect(outcomeOf(apply(state, "cleo", act.buzz))).toBe("Accepted");
  });

  it("stops when everyone has answered wrong, and the host reveals", () => {
    let state: BoardState = buzzing();
    for (const contestant of CONTESTANTS) {
      state = applyOk(applyOk(state, contestant, act.buzz), HOST, act.judge(false));
    }
    const unanswered = expectPhase(state, "Unanswered");
    expect(unanswered.attempts.map((attempt) => attempt.points)).toEqual([
      -PLAIN_VALUE,
      -PLAIN_VALUE,
      -PLAIN_VALUE,
    ]);
    expect(applyOk(unanswered, HOST, act.reveal)._tag).toBe("Revealed");
  });

  it("closes the buzzers when nobody presses in time, keeping control", () => {
    const state = buzzing();
    const closed = tickOk(state, BoardAction.cases.BuzzWindowClosed.make({ at: state.closesAt }));
    const revealed = expectPhase(applyOk(closed, HOST, act.reveal), "Revealed");
    expect(revealed.table.chooserId).toBe(state.table.chooserId);
  });

  it("lets the host skip a question being read, cancelling its timer", () => {
    const result = Result.getOrThrow(apply(reading(), HOST, act.reveal));
    expect(result.state._tag).toBe("Revealed");
    expect(result.timers).toContainEqual({ _tag: "Cancel", id: OPEN_TIMER_ID });
  });
});

describe("Gift cells", () => {
  it("must go to another player, who answers alone", () => {
    const state = gifting();
    const chooser = state.table.chooserId;
    expect(outcomeOf(apply(state, chooser, act.gift(chooser)))).toBe("Invalid");
    const [other = ""] = othersThan(chooser);
    expect(outcomeOf(apply(state, other, act.gift(chooser)))).toBe("NotYourTurn");
    const answering = expectPhase(applyOk(state, chooser, act.gift(other)), "Answering");
    expect(answering).toMatchObject({ responderId: other, solo: true });
  });

  it("ends the question on a wrong answer instead of reopening the buzzers", () => {
    const state = gifting();
    const [other = ""] = othersThan(state.table.chooserId);
    const answering = applyOk(state, HOST, act.gift(other));
    const revealed = expectPhase(applyOk(answering, HOST, act.judge(false)), "Revealed");
    expect(pointsOf(revealed, other)).toBe(-valueOf(1, 2));
  });
});

describe("Bid cells", () => {
  const value = valueOf(1, 4);

  it("takes bids from the value up to the player's score", () => {
    const state = bidding();
    expect(outcomeOf(apply(state, "ana", act.bid(value - 100)))).toBe("Invalid");
    expect(outcomeOf(apply(state, "ana", act.bid(value + 100)))).toBe("Invalid");
    expect(outcomeOf(apply(state, "ana", act.bid(value)))).toBe("Accepted");
    expect(outcomeOf(apply(state, HOST, act.bid(value)))).toBe("NotSeated");
  });

  it("gives the question to the highest bid", () => {
    let state: BoardState = picking();
    state = scoreOn(state, { theme: 1, row: 4 }, "ben");
    state = scoreOn(state, { theme: 1, row: 3 }, "cleo");
    state = scoreOn(state, { theme: 3, row: 4 }, "cleo");
    state = applyOk(state, HOST, act.pick({ theme: 0, row: 4 }));
    state = applyOk(state, "cleo", act.bid(900));
    state = applyOk(state, "ben", act.bid(500));
    const settled = applyOk(state, "ana", act.passBid);
    expect(expectPhase(settled, "Answering")).toMatchObject({
      responderId: "cleo",
      stake: 900,
      solo: true,
    });
  });

  it("goes to the player in control at its value when everyone passes", () => {
    let state: BoardState = bidding();
    for (const contestant of CONTESTANTS) state = applyOk(state, contestant, act.passBid);
    const chooser = expectPhase(state, "Answering");
    expect(chooser).toMatchObject({ responderId: chooser.table.chooserId, stake: value });
  });

  it("breaks a tie for the earlier bid", () => {
    let state: BoardState = bidding();
    state = applyOk(state, "cleo", act.bid(value));
    state = applyOk(state, "ana", act.bid(value));
    state = applyOk(state, "ben", act.passBid);
    expect(expectPhase(state, "Answering").responderId).toBe("cleo");
  });

  it("settles on the bids in when the window closes", () => {
    const state = expectPhase(applyOk(bidding(), "ben", act.bid(value)), "Bidding");
    const result = Result.getOrThrow(
      applyAs(state, CLOCK, BoardAction.cases.BidsClosed.make({ at: state.closesAt })),
    );
    expect(expectPhase(result.state, "Answering").responderId).toBe("ben");
    const ended = Result.getOrThrow(apply(state, "ana", act.bid(value)));
    expect(ended.state._tag).toBe("Bidding");
    const done = Result.getOrThrow(apply(ended.state, "cleo", act.passBid));
    expect(done.timers).toContainEqual({ _tag: "Cancel", id: BID_TIMER_ID });
  });

  it("never tells anyone what was bid until it is settled", () => {
    const state = applyOk(bidding(), "ben", act.bid(value));
    const events = Result.getOrThrow(apply(state, "ana", act.bid(value))).events;
    expect(JSON.stringify(events)).not.toContain(String(value));
  });
});

describe("Rounds", () => {
  it("moves to round two with the player furthest behind in control", () => {
    let state: BoardState = picking();
    state = scoreOn(state, { theme: 1, row: 4 }, "ana");
    state = scoreOn(state, { theme: 1, row: 1 }, "ben", false);
    const second = expectPhase(applyOk(state, HOST, act.endRound), "Picking");
    expect(second.table.round).toBe(2);
    expect(second.table.played).toEqual([]);
    expect(second.table.chooserId).toBe("ben");
  });

  it("ends the round by itself once every cell is played", () => {
    let state: BoardState = picking();
    for (let theme = 0; theme < 5; theme++) {
      for (let row = 0; row < 5; row++) {
        if (state._tag === "Picking") state = applyOk(state, HOST, act.pick({ theme, row }));
        if (state._tag === "Gifting") {
          const [other = ""] = othersThan(state.table.chooserId);
          state = applyOk(state, HOST, act.gift(other));
        }
        if (state._tag === "Bidding") {
          for (const contestant of CONTESTANTS) state = applyOk(state, contestant, act.passBid);
        }
        if (state._tag === "Answering") state = applyOk(state, HOST, act.judge(true));
        else state = applyOk(state, HOST, act.reveal);
        state = applyOk(state, HOST, act.continue);
      }
    }
    expect(expectPhase(state, "Picking").table.round).toBe(2);
  });

  it("opens the last cell of a round without a pick, for the player in control", () => {
    const cells = Array.from({ length: 25 }, (_, index) => ({
      theme: Math.floor(index / 5),
      row: index % 5,
    }));
    const last = cells.at(-1) ?? PLAIN;
    let state: BoardState = picking();
    let lastEvents: ReadonlyArray<unknown> = [];
    for (const cell of cells.slice(0, -1)) {
      state = applyOk(state, HOST, act.pick(cell));
      if (state._tag === "Gifting") {
        const [other = ""] = othersThan(state.table.chooserId);
        state = applyOk(state, HOST, act.gift(other));
      }
      if (state._tag === "Bidding") {
        for (const contestant of CONTESTANTS) state = applyOk(state, contestant, act.passBid);
      }
      if (state._tag === "Answering") state = applyOk(state, HOST, act.judge(true));
      else state = applyOk(state, HOST, act.reveal);
      const continued = Result.getOrThrow(apply(state, HOST, act.continue));
      state = continued.state;
      lastEvents = continued.events;
    }
    expect(state._tag).not.toBe("Picking");
    expect(lastEvents).toContainEqual(expect.objectContaining({ _tag: "CellPicked", cell: last }));
  });
});

describe("The final", () => {
  it("is played only by players with points, from the fewest points up", () => {
    expect(finalWagers().finalists).toEqual(["ben", "ana"]);
  });

  it("refuses a wager above the score and a non-finalist", () => {
    const state = finalWagers();
    expect(outcomeOf(apply(state, "ben", act.wager(300)))).toBe("Invalid");
    expect(outcomeOf(apply(state, "cleo", act.wager(0)))).toBe("NotYourTurn");
  });

  it("counts a missing wager as nothing when the window closes", () => {
    const state = expectPhase(applyOk(finalWagers(), "ana", act.wager(200)), "FinalWagers");
    const closed = tickOk(state, BoardAction.cases.WagersClosed.make({ at: state.closesAt }));
    expect(expectPhase(closed, "FinalAnswers").wagers).toEqual([
      { playerId: "ben", wager: 0 },
      { playerId: "ana", wager: 200 },
    ]);
  });

  it("judges a missing answer as empty", () => {
    const state = expectPhase(
      applyOk(finalAnswers(), "ana", act.answerFinal("Bell")),
      "FinalAnswers",
    );
    const closed = tickOk(state, BoardAction.cases.FinalAnswersClosed.make({ at: state.closesAt }));
    expect(expectPhase(closed, "FinalJudging").responses).toContainEqual({
      playerId: "ben",
      response: "",
    });
  });

  it("wins or loses each wager as the host judges, then ranks everyone", () => {
    const state = finalJudging();
    const afterBen = expectPhase(applyOk(state, HOST, act.judgeFinal(false)), "FinalJudging");
    expect(afterBen.verdicts).toEqual([
      { playerId: "ben", response: "Edison", wager: 100, correct: false },
    ]);
    const over = gameOver();
    expect(over.standings).toEqual([
      { playerId: "ana", points: 1000, rank: 1 },
      { playerId: "ben", points: 100, rank: 2 },
      { playerId: "cleo", points: -300, rank: 3 },
    ]);
    expect(over.final?.answer).toBe("Alexander Graham Bell");
  });

  it("is skipped when nobody has points", () => {
    let state: BoardState = picking();
    state = applyOk(applyOk(state, HOST, act.endRound), HOST, act.endRound);
    const over = expectPhase(state, "GameOver");
    expect(over.final).toBeNull();
    expect(over.standings.every((standing) => standing.rank === 1)).toBe(true);
  });

  it("starts over with the same set", () => {
    const again = expectPhase(applyOk(gameOver(), HOST, act.playAgain), "Setup");
    expect(again.set).toEqual(expectPhase(setup(), "Setup").set);
  });
});
