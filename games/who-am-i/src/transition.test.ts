import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { RESULTS_HOLD_MS } from "@partyround/game-sdk";
import { WhoAmI } from "./definition";
import type { WhoAmIAction, WhoAmIState } from "./schema";
import {
  apply,
  applyOk,
  context,
  guessing,
  HOST,
  NOW,
  PLAYERS,
  rejectionOf,
  roleNameFor,
  roundOver,
  writing,
} from "./fixtures.test-support";

const phases: Record<WhoAmIState["_tag"], () => WhoAmIState> = {
  Writing: writing,
  Guessing: guessing,
  RoundOver: roundOver,
};

const actions: Record<WhoAmIAction["_tag"], WhoAmIAction> = {
  WriteRole: { _tag: "WriteRole", name: "Napoleon" },
  DealRoles: {
    _tag: "DealRoles",
    roles: [{ name: "Napoleon" }, { name: "Cleopatra" }, { name: "Caesar" }],
  },
  Guess: { _tag: "Guess", guess: "Nobody" },
  NextRound: { _tag: "NextRound" },
};

const holderOnTurn = (state: WhoAmIState) => {
  if (state._tag !== "Guessing") return HOST;
  return state.cards.find((card) => card.position === state.turn)?.holder ?? HOST;
};

// Every phase × action pair, as the host or the player whose turn it is.
const expectedOutcome: Record<WhoAmIState["_tag"], Record<WhoAmIAction["_tag"], string>> = {
  Writing: {
    WriteRole: "Accepted",
    DealRoles: "Accepted",
    Guess: "WrongPhase",
    NextRound: "WrongPhase",
  },
  Guessing: {
    WriteRole: "WrongPhase",
    DealRoles: "WrongPhase",
    Guess: "Accepted",
    NextRound: "WrongPhase",
  },
  RoundOver: {
    WriteRole: "WrongPhase",
    DealRoles: "WrongPhase",
    Guess: "WrongPhase",
    // Sent the moment the results show: they stay up a while first (see the hold test below).
    NextRound: "Invalid",
  },
};

const afterResults = { now: NOW + RESULTS_HOLD_MS };

describe("Who Am I transition", () => {
  for (const [phase, makeState] of Object.entries(phases)) {
    for (const [tag, action] of Object.entries(actions)) {
      it(`${phase} × ${tag}`, () => {
        const state = makeState();
        const outcome = rejectionOf(state, holderOnTurn(state), action);
        expect(outcome).toBe(expectedOutcome[state._tag][action._tag]);
      });
    }
  }

  it("deals one card per player, never to its author", () => {
    const { cards } = writing();
    expect(cards.map((card) => card.author).sort()).toEqual([...PLAYERS].sort());
    expect(cards.every((card) => card.author !== card.holder)).toBe(true);
    expect(new Set(cards.map((card) => card.position)).size).toBe(PLAYERS.length);
  });

  it("deals the same cards for the same seed", () => {
    expect(WhoAmI.initial({}, context())).toEqual(WhoAmI.initial({}, context()));
  });

  it("starts guessing at the lowest position once every role is written", () => {
    const state = guessing();
    expect(state).toMatchObject({ _tag: "Guessing", turn: 0 });
  });

  it("passes the turn on a missed guess and says what was guessed", () => {
    const state = guessing();
    const holder = holderOnTurn(state);
    const step = Result.getOrThrow(apply(state, holder, { _tag: "Guess", guess: "Wrong" }));
    expect(step.state).toMatchObject({
      _tag: "Guessing",
      turn: 1,
      lastGuess: { number: 1, playerId: holder, guess: "Wrong", isRight: false },
    });
    expect(step.events).toEqual([
      { _tag: "GuessMissed", playerId: holder },
      { _tag: "TurnPassed", turn: 1 },
    ]);
  });

  it("says a right guess was right as the turn passes on", () => {
    const state = guessing();
    const holder = holderOnTurn(state);
    const card = state.cards.find((candidate) => candidate.holder === holder);
    const guess = roleNameFor(card?.author ?? "");
    expect(applyOk(state, holder, { _tag: "Guess", guess })).toMatchObject({
      turn: 1,
      lastGuess: { playerId: holder, guess, isRight: true },
    });
  });

  it("gives the last player left another go after a miss", () => {
    const state = PLAYERS.slice(0, 2).reduce<WhoAmIState>((current) => {
      if (current._tag !== "Guessing") return current;
      const card = current.cards.find((candidate) => candidate.position === current.turn);
      return applyOk(current, card?.holder ?? "", {
        _tag: "Guess",
        guess: roleNameFor(card?.author ?? ""),
      });
    }, guessing());
    const holder = holderOnTurn(state);
    expect(applyOk(state, holder, { _tag: "Guess", guess: "Wrong" })).toMatchObject({
      turn: 2,
      lastGuess: { number: 3, playerId: holder, isRight: false },
    });
  });

  it("refuses a guess out of turn", () => {
    const state = guessing();
    const other = PLAYERS.find((player) => player !== holderOnTurn(state)) ?? HOST;
    expect(rejectionOf(state, other, actions.Guess)).toBe("NotYourTurn");
  });

  it("ends the round when every role is guessed, case-insensitively", () => {
    expect(roundOver()._tag).toBe("RoundOver");
    const state = guessing();
    const card = state.cards.find((candidate) => candidate.holder === holderOnTurn(state));
    const guess = ` ${roleNameFor(card?.author ?? "").toUpperCase()} `;
    expect(applyOk(state, holderOnTurn(state), { _tag: "Guess", guess })._tag).toBe("Guessing");
  });

  it("lets only the host start the next round", () => {
    expect(rejectionOf(roundOver(), "ben", actions.NextRound)).toBe("NotHost");
    expect(applyOk(roundOver(), HOST, actions.NextRound, afterResults)).toMatchObject({
      _tag: "Writing",
      round: 2,
    });
  });

  it("keeps the round's results up for the hold, unless the host holds the button down", () => {
    const over = roundOver();
    expect(over).toMatchObject({ _tag: "RoundOver", heldUntil: NOW + RESULTS_HOLD_MS });
    const justBefore = { now: NOW + RESULTS_HOLD_MS - 1 };
    expect(rejectionOf(over, HOST, actions.NextRound, justBefore)).toBe("Invalid");
    const early = { _tag: "NextRound", early: true } as const;
    expect(applyOk(over, HOST, early)).toMatchObject({ _tag: "Writing", round: 2 });
    expect(WhoAmI.projectDisplay(over)).toMatchObject({ heldUntil: NOW + RESULTS_HOLD_MS });
  });

  it("refuses timer-driven actions", () => {
    const result = WhoAmI.transition(
      writing(),
      { actor: { _tag: "Timer" }, action: actions.NextRound },
      context(),
    );
    expect(Result.isFailure(result)).toBe(true);
  });

  it("lets only the host deal a pack's roles", () => {
    const guest = PLAYERS.find((player) => player !== HOST)!;
    expect(rejectionOf(writing(), guest, actions.DealRoles)).toBe("NotHost");
  });

  it("keeps hand-written roles and leaves seats blank when the pack runs out", () => {
    const author = writing().cards[0]!.author;
    const written = applyOk(writing(), author, { _tag: "WriteRole", name: "Napoleon" });
    const dealt = applyOk(written, HOST, {
      _tag: "DealRoles",
      roles: [{ name: "napoleon" }, { name: "Caesar" }],
    });
    const secrets = dealt.cards.map((card) => card.secret);
    expect(dealt._tag).toBe("Writing");
    expect(secrets.filter((secret) => secret._tag === "Blank")).toHaveLength(1);
    expect(secrets.filter((secret) => secret._tag === "Written").map((s) => s._tag)).toHaveLength(
      2,
    );
  });
});
