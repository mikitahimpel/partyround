import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { checkNight, emptyNight, formOf, moveRound } from "./night-draft";

const rounds = [
  { key: 0, gameId: "quiz" as const, packId: "p1", topicGrid: true },
  { key: 1, gameId: "board" as const, packId: "p2" },
];

describe("night draft", () => {
  it("needs a name, a game and a pack for every game", () => {
    expect(Result.isFailure(checkNight(emptyNight()))).toBe(true);
    expect(Result.isFailure(checkNight({ ...emptyNight(), title: "Friday" }))).toBe(true);
    const unpicked = { ...emptyNight(), title: "Friday", rounds: [{ ...rounds[0]!, packId: "" }] };
    const checked = checkNight(unpicked);
    expect(Result.isFailure(checked) && checked.failure[0]?.path).toEqual(["rounds", 0]);
  });

  it("sends the quiz topic grid as a round setting and Board's pack alone", () => {
    const night = Result.getOrThrow(checkNight({ ...emptyNight(), title: "Friday", rounds }));
    expect(night.rounds).toEqual([
      { gameId: "quiz", packId: "p1", settings: { topicGrid: true } },
      { gameId: "board", packId: "p2" },
    ]);
    const form = formOf({ ...night, id: "n", ownerId: "o", createdAt: 0, updatedAt: 0 });
    expect(form.rounds[0]).toMatchObject({ gameId: "quiz", topicGrid: true });
    expect(form.rounds[1]).toMatchObject({ gameId: "board", packId: "p2" });
  });

  it("reorders within bounds", () => {
    expect(moveRound(rounds, 0, 1).map((round) => round.key)).toEqual([1, 0]);
    expect(moveRound(rounds, 0, -1)).toBe(rounds);
  });
});
