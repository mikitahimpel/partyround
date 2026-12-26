import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { cancel, schedule } from "@partyround/game-core";
import { CLUE_TIMER_ID, CLUE_WINDOW_MS, SEND_TIMER_ID, SEND_WINDOW_MS } from "../rules";
import {
  apply,
  applyAs,
  applyOk,
  choosing,
  CLOCK,
  clueTimeouts,
  expectPhase,
  gameOver,
  guessersOf,
  HOST,
  NOW,
  outcomeOf,
  PICKS,
  PLAYERS,
  revealing,
  roundOver,
  sending,
  tickOk,
  wrongIndex,
} from "../fixtures.test-support";

describe("Signal round flow", () => {
  it("deals six candidates, a 16-word grid and a 45 s send window", () => {
    const step = Result.getOrThrow(apply(choosing(), HOST, { _tag: "Begin" }));
    const state = expectPhase(step.state, "Sending");
    expect(state.round.candidates).toHaveLength(6);
    expect(state.round.grid).toHaveLength(16);
    expect(state.round.senderId).toBe(PLAYERS[0]);
    expect(state.deadline).toBe(NOW + SEND_WINDOW_MS);
    expect(step.events.map((event) => event._tag)).toEqual(["GameBegan", "RoundStarted"]);
    expect(step.timers).toEqual([
      schedule(SEND_TIMER_ID, NOW + SEND_WINDOW_MS, { _tag: "SendTimedOut", round: 1 }),
    ]);
  });

  it("lets only the Sender send three different clues", () => {
    const state = sending();
    const guesser = guessersOf(state)[0] ?? "";
    const send = { _tag: "SendClues", picks: PICKS } as const;
    expect(outcomeOf(apply(state, guesser, send))).toBe("NotYourTurn");
    const repeated = { _tag: "SendClues", picks: [4, 4, 5] } as const;
    expect(outcomeOf(apply(state, state.round.senderId, repeated))).toBe("Invalid");
  });

  it("reveals the first clue at once and schedules the next window", () => {
    const state = sending();
    const step = Result.getOrThrow(
      apply(state, state.round.senderId, { _tag: "SendClues", picks: [5, 0, 9] }),
    );
    const next = expectPhase(step.state, "Revealing");
    expect(next.clues).toEqual([5, 0, 9].map((pick) => state.round.grid[pick]));
    expect(next.shown).toBe(1);
    expect(step.events).toEqual([
      { _tag: "ClueRevealed", round: 1, shown: 1, clue: state.round.grid[5] },
    ]);
    expect(step.timers).toEqual([
      cancel(SEND_TIMER_ID),
      schedule(CLUE_TIMER_ID, NOW + CLUE_WINDOW_MS, { _tag: "ClueTimedOut", round: 1, shown: 1 }),
    ]);
  });

  it("ends a round without clues when the Sender runs out of time", () => {
    const step = Result.getOrThrow(applyAs(sending(), CLOCK, { _tag: "SendTimedOut", round: 1 }));
    const over = expectPhase(step.state, "RoundOver");
    expect(over.clues).toEqual([]);
    expect(over.awards.every((award) => award.points === 0)).toBe(true);
    expect(step.events.map((event) => event._tag)).toEqual(["SendMissed", "RoundEnded"]);
  });

  it("ignores a stale timer", () => {
    const stale = { _tag: "SendTimedOut", round: 2 } as const;
    expect(outcomeOf(applyAs(sending(), CLOCK, stale))).toBe("Invalid");
    const late = { _tag: "ClueTimedOut", round: 1, shown: 2 } as const;
    expect(outcomeOf(applyAs(revealing(), CLOCK, late))).toBe("Invalid");
  });

  it("records each lock with the clue it followed and refuses a second lock", () => {
    const state = revealing();
    const [guesser = ""] = guessersOf(state);
    const second = tickOk(state, { _tag: "ClueTimedOut", round: 1, shown: 1 });
    const locked = expectPhase(
      applyOk(second, guesser, { _tag: "Lock", candidateIndex: 2 }),
      "Revealing",
    );
    expect(locked.locks).toEqual([
      {
        playerId: guesser,
        candidateIndex: 2,
        afterClue: 2,
        correct: state.round.targetIndex === 2,
      },
    ]);
    expect(outcomeOf(apply(locked, guesser, { _tag: "Lock", candidateIndex: 3 }))).toBe(
      "AlreadyDone",
    );
    expect(
      outcomeOf(apply(locked, state.round.senderId, { _tag: "Lock", candidateIndex: 1 })),
    ).toBe("NotYourTurn");
    expect(outcomeOf(apply(locked, "late", { _tag: "Lock", candidateIndex: 1 }))).toBe("NotSeated");
  });

  it("ends the round after the third clue's window", () => {
    const over = clueTimeouts(1).reduce(tickOk, revealing());
    expect(over._tag).toBe("RoundOver");
  });

  it("ends the round early once every connected guesser locked", () => {
    const state = roundOver();
    const target = state.round.targetIndex;
    const [first, second, third] = guessersOf(state);
    expect(state.locks.map((lock) => [lock.playerId, lock.correct])).toEqual([
      [first, true],
      [second, false],
      [third, true],
    ]);
    expect(wrongIndex(target)).not.toBe(target);
    expect(state.awards).toEqual([
      { playerId: state.round.senderId, points: 4 },
      { playerId: first, points: 3 },
      { playerId: second, points: 0 },
      { playerId: third, points: 3 },
    ]);
    expect(state.table.scores).toEqual(state.awards);
  });

  it("does not wait for a guesser who disconnected", () => {
    const state = revealing();
    const [first = "", second = ""] = guessersOf(state);
    const connected = { players: [state.round.senderId, first, second] };
    const afterFirst = applyOk(state, first, { _tag: "Lock", candidateIndex: 0 });
    const step = Result.getOrThrow(
      apply(afterFirst, second, { _tag: "Lock", candidateIndex: 1 }, connected),
    );
    expect(step.state._tag).toBe("RoundOver");
    expect(step.timers).toEqual([cancel(CLUE_TIMER_ID)]);
  });

  it("rotates the Sender every round and ends after each player sent once", () => {
    const next = expectPhase(applyOk(roundOver(), HOST, { _tag: "NextRound" }), "Sending");
    expect(next.round.number).toBe(2);
    expect(next.round.senderId).toBe(PLAYERS[1]);
    const over = gameOver();
    expect(over.standings).toHaveLength(PLAYERS.length);
  });

  it("plays again with the same deck and cycles", () => {
    const over = gameOver();
    expect(applyOk(over, HOST, { _tag: "PlayAgain" })).toEqual({
      _tag: "Choosing",
      deck: over.deck,
      cycles: over.cycles,
    });
  });

  it("plays one round per player per cycle", () => {
    const twoCycles = applyOk(choosing(), HOST, { _tag: "SetCycles", cycles: 2 });
    const started = Result.getOrThrow(apply(twoCycles, HOST, { _tag: "Begin" }));
    expect(started.events[0]).toEqual({ _tag: "GameBegan", totalRounds: 8 });
  });
});
