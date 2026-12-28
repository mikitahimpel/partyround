import { describe, expect, it } from "vitest";
import { demoSeats, type Standings } from "@partyround/game-sdk/screen";
import { signalDemo } from "./demo";
import { signalStandings } from "./standings";

const viewAt = (beat: number) => signalDemo[beat]!(0);

const marksByPlayer = (standings: Standings) =>
  standings._tag === "Empty"
    ? {}
    : Object.fromEntries(
        standings.entries.map((entry) => [
          entry.standee._tag === "Player" ? entry.standee.playerId : "",
          entry.mark,
        ]),
      );

describe("signal standings", () => {
  it("has nothing to rank while the deck is chosen", () => {
    expect(signalStandings(viewAt(0), demoSeats)._tag).toBe("Empty");
  });

  it("marks the sender and the guessers who locked in", () => {
    expect(marksByPlayer(signalStandings(viewAt(3), demoSeats))).toMatchObject({
      "p-ana": "turn",
      "p-ben": "done",
      "p-chloe": "none",
    });
  });

  it("scores every player after the round", () => {
    const standings = signalStandings(viewAt(4), demoSeats);
    expect(standings._tag).toBe("Scores");
  });
});
