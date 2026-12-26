import { describe, expect, it } from "vitest";
import type { WhoAmIModel } from "@partyround/game-who-am-i";
import type { Player, Role } from "@partyround/schema";
import { finalStandings, makeTable } from "./who-am-i-view";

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
  round: 0,
  isGuessed,
});

const roles = [role("ana", "ben", true), role("ben", "cleo", true), role("cleo", "ana", false)];

const model: WhoAmIModel = {
  phase: "RoundOver",
  round: 0,
  roles,
  guessedCount: 2,
  turnRole: undefined,
  isMyTurn: false,
  hasWritten: true,
  writers: ["ana", "ben", "cleo"],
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
