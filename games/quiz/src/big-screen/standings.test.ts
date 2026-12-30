import { describe, expect, it } from "vitest";
import { demoSeats, type StandingEntry, type Standings } from "@partyround/game-sdk/screen";
import { quizDemo } from "./demo";
import { quizStandings } from "./standings";

const viewAt = (beat: number) => quizDemo[beat]!(0);
const ROUND_OVER_BEAT = quizDemo.length - 1;

const entriesOf = (standings: Standings): ReadonlyArray<StandingEntry> =>
  standings._tag === "Empty" ? [] : standings.entries;

describe("quiz standings", () => {
  it("ticks the players who answered the open question", () => {
    const entries = entriesOf(quizStandings(viewAt(2), demoSeats));
    expect(entries.filter((entry) => entry.mark === "done")).toHaveLength(4);
  });

  it("scores players once the round is over; the screen ranks them", () => {
    const standings = quizStandings(viewAt(ROUND_OVER_BEAT), demoSeats);
    expect(standings._tag).toBe("Scores");
    expect(entriesOf(standings).map((entry) => entry.points)).toEqual([20, 0, 20, 0, 20]);
  });

  it("scores teams as teams, each in its position's colour", () => {
    const teams = [
      { id: "t-red", name: "Red", playerIds: ["p-ana", "p-ben"] },
      { id: "t-blue", name: "Blue", playerIds: ["p-chloe"] },
    ];
    const over = viewAt(ROUND_OVER_BEAT);
    const view = over._tag === "RoundOver" ? { ...over, teams } : over;
    const entries = entriesOf(quizStandings(view, demoSeats));
    expect(entries.map((entry) => [entry.standee, entry.points])).toEqual(
      expect.arrayContaining([
        [expect.objectContaining({ _tag: "Team", name: "Red" }), 20],
        [expect.objectContaining({ _tag: "Team", name: "Blue" }), 20],
      ]),
    );
  });
});
