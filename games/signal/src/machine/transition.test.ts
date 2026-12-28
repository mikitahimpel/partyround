import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { builtInDeck } from "../decks";
import type { SignalAction } from "../schema/action";
import type { SignalState } from "../schema/state";
import {
  apply,
  applyAs,
  choosing,
  CLOCK,
  gameOver,
  HOST,
  outcomeOf,
  PICKS,
  revealing,
  roundOver,
  sending,
} from "../fixtures.test-support";

const phases: Record<SignalState["_tag"], () => SignalState> = {
  Choosing: choosing,
  Sending: sending,
  Revealing: revealing,
  RoundOver: roundOver,
  GameOver: gameOver,
};

const actions: Record<SignalAction["_tag"], SignalAction> = {
  PickDeck: { _tag: "PickDeck", deck: builtInDeck("ru") },
  SetCycles: { _tag: "SetCycles", cycles: 2 },
  Begin: { _tag: "Begin" },
  SendClues: { _tag: "SendClues", picks: PICKS },
  Lock: { _tag: "Lock", candidateIndex: 0 },
  NextRound: { _tag: "NextRound" },
  PlayAgain: { _tag: "PlayAgain" },
  SendTimedOut: { _tag: "SendTimedOut", round: 1 },
  ClueTimedOut: { _tag: "ClueTimedOut", round: 1, shown: 1 },
};

const CLOCK_ACTIONS: ReadonlyArray<SignalAction["_tag"]> = ["SendTimedOut", "ClueTimedOut"];

type Outcome = "Accepted" | "WrongPhase";
const W = "WrongPhase";

// Every phase × action pair. Players act as the host; clock actions come from the timer.
// In Sending the host may not be the Sender, and in Revealing the host may be the Sender,
// so those cells are resolved against the dealt round below.
const expectedOutcome: Record<SignalState["_tag"], Record<SignalAction["_tag"], Outcome>> = {
  Choosing: {
    PickDeck: "Accepted",
    SetCycles: "Accepted",
    Begin: "Accepted",
    SendClues: W,
    Lock: W,
    NextRound: W,
    PlayAgain: W,
    SendTimedOut: W,
    ClueTimedOut: W,
  },
  Sending: {
    PickDeck: W,
    SetCycles: W,
    Begin: W,
    SendClues: "Accepted",
    Lock: W,
    NextRound: W,
    PlayAgain: W,
    SendTimedOut: "Accepted",
    ClueTimedOut: W,
  },
  Revealing: {
    PickDeck: W,
    SetCycles: W,
    Begin: W,
    SendClues: W,
    Lock: "Accepted",
    NextRound: W,
    PlayAgain: W,
    SendTimedOut: W,
    ClueTimedOut: "Accepted",
  },
  RoundOver: {
    PickDeck: W,
    SetCycles: W,
    Begin: W,
    SendClues: W,
    Lock: W,
    NextRound: "Accepted",
    PlayAgain: W,
    SendTimedOut: W,
    ClueTimedOut: W,
  },
  GameOver: {
    PickDeck: W,
    SetCycles: W,
    Begin: W,
    SendClues: W,
    Lock: W,
    NextRound: W,
    PlayAgain: "Accepted",
    SendTimedOut: W,
    ClueTimedOut: W,
  },
};

const actingPlayer = (state: SignalState, tag: SignalAction["_tag"]) => {
  if (state._tag === "Sending" && tag === "SendClues") return state.round.senderId;
  if (state._tag === "Revealing" && tag === "Lock") {
    return state.round.senderId === HOST ? "ben" : HOST;
  }
  return HOST;
};

const run = (state: SignalState, action: SignalAction) => {
  if (CLOCK_ACTIONS.includes(action._tag)) return applyAs(state, CLOCK, action);
  return apply(state, actingPlayer(state, action._tag), action);
};

describe("Signal transition", () => {
  for (const [phase, makeState] of Object.entries(phases)) {
    for (const [tag, action] of Object.entries(actions)) {
      it(`${phase} × ${tag}`, () => {
        const state = makeState();
        expect(outcomeOf(run(state, action))).toBe(expectedOutcome[state._tag][action._tag]);
      });
    }
  }

  it("keeps host actions for the host", () => {
    for (const action of [actions.PickDeck, actions.SetCycles, actions.Begin]) {
      expect(outcomeOf(apply(choosing(), "ben", action))).toBe("NotHost");
    }
    expect(outcomeOf(apply(roundOver(), "ben", actions.NextRound))).toBe("NotHost");
    expect(outcomeOf(apply(gameOver(), "ben", actions.PlayAgain))).toBe("NotHost");
  });

  it("refuses clock actions from players and player actions from the clock", () => {
    expect(outcomeOf(apply(sending(), HOST, actions.SendTimedOut))).toBe("Invalid");
    expect(outcomeOf(apply(revealing(), HOST, actions.ClueTimedOut))).toBe("Invalid");
    expect(outcomeOf(applyAs(revealing(), CLOCK, actions.Lock))).toBe("Invalid");
  });

  it("needs three to twelve players to begin", () => {
    const two = { players: ["ana", "ben"] };
    expect(outcomeOf(apply(choosing(), HOST, actions.Begin, two))).toBe("NotEnoughPlayers");
    const crowd = { players: Array.from({ length: 13 }, (_, index) => `p${index}`) };
    expect(outcomeOf(apply(choosing(), HOST, actions.Begin, crowd))).toBe("Invalid");
  });

  it("starts with the configured cycles and a locale's built-in deck", () => {
    const state = choosing();
    expect(state).toMatchObject({ _tag: "Choosing", cycles: 1, deck: { locale: "en" } });
    const step = Result.getOrThrow(apply(state, HOST, actions.PickDeck));
    expect(step.events).toEqual([
      { _tag: "DeckPicked", deck: { id: "ru-home", title: "Дома", locale: "ru" } },
    ]);
  });
});
