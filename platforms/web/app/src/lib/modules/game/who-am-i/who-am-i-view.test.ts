import { describe, expect, it } from "vitest";
import { Result } from "effect";
import { RESULTS_HOLD_MS } from "@partyround/game-sdk";
import { projectWhoAmIClient, WhoAmI, type WhoAmIModel } from "@partyround/game-who-am-i";
import type { Player, Role } from "@partyround/schema";
import { displayRound, finalStandings, makeTable } from "./who-am-i-view";

const player = (userId: string): Player => ({
  userId,
  displayName: userId,
  isAdmin: false,
  status: "ready",
});

const role = (createdBy: string, createdTo: string, isGuessed: boolean): Role => ({
  createdBy,
  createdTo,
  name: "Frida",
  position: 0,
  round: 1,
  isGuessed,
});

const roles = [role("ana", "ben", true), role("ben", "cleo", true), role("cleo", "ana", false)];

const model: WhoAmIModel = {
  phase: "RoundOver",
  round: 1,
  roles,
  guessedCount: 2,
  turnRole: undefined,
  isMyTurn: false,
  hasWritten: true,
  writers: ["ana", "ben", "cleo"],
  lastGuess: undefined,
};

const labels = { guessed: "Guessed", notGuessed: "Not guessed" };

describe("finalStandings", () => {
  it("puts everyone who guessed on a shared first place", () => {
    const table = makeTable(model, ["ana", "ben", "cleo"].map(player), "ana");
    const standings = finalStandings(table, labels).map((entry) => [
      entry.id,
      entry.rank,
      entry.scoreText,
      entry.isYou,
    ]);
    expect(standings).toEqual([
      ["ben", 1, "Guessed", false],
      ["cleo", 1, "Guessed", false],
      ["ana", 3, "Not guessed", true],
    ]);
  });
});

describe("displayRound", () => {
  const PLAYERS = ["ana", "ben"];
  const context = { now: 0, seed: 1, players: PLAYERS };
  const host = { _tag: "Player", playerId: "ana", role: "host" } as const;
  const viewOf = (state: ReturnType<typeof WhoAmI.initial>) =>
    projectWhoAmIClient(WhoAmI.projectPlayer(state, "ana"), { viewer: "ana", seats: [] });

  it("calls the game's first round round 1, and the one after it round 2", () => {
    const first = WhoAmI.initial({}, context);
    expect(displayRound(viewOf(first))).toBe(1);
    const dealt = WhoAmI.transition(
      first,
      { actor: host, action: { _tag: "DealRoles", roles: [{ name: "Ada" }, { name: "Frida" }] } },
      context,
    );
    let state = Result.getOrThrow(dealt).state;
    while (state._tag === "Guessing") {
      const { turn } = state;
      const card = state.cards.find((candidate) => candidate.position === turn)!;
      const name = card.secret._tag === "Written" ? card.secret.name : "";
      const actor = { _tag: "Player", playerId: card.holder, role: "guest" } as const;
      const guessed = WhoAmI.transition(
        state,
        { actor, action: { _tag: "Guess", guess: name } },
        context,
      );
      state = Result.getOrThrow(guessed).state;
    }
    expect(state._tag).toBe("RoundOver");
    expect(displayRound(viewOf(state))).toBe(1);
    const afterResults = { ...context, now: context.now + RESULTS_HOLD_MS };
    const nextRound = { actor: host, action: { _tag: "NextRound" } } as const;
    const next = WhoAmI.transition(state, nextRound, afterResults);
    expect(displayRound(viewOf(Result.getOrThrow(next).state))).toBe(2);
  });
});
