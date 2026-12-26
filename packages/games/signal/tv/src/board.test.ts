import { describe, expect, it } from "@effect/vitest";
import { boardRows } from "@partyround/tv-ui/model";
import { demoSeats } from "@partyround/tv-ui/demo";

import { signalBoard } from "./board.ts";
import { signalDemo } from "./demo.ts";

const viewAt = (beat: number) => signalDemo[beat]!(0);

describe("signal board", () => {
  it("has nothing to rank while the deck is chosen", () => {
    expect(signalBoard(viewAt(0), demoSeats)._tag).toBe("Empty");
  });

  it("marks the sender and the guessers who locked in", () => {
    const rows = boardRows(signalBoard(viewAt(3), demoSeats));
    const marks = Object.fromEntries(rows.map((row) => [row.name, row.mark]));
    expect(marks).toMatchObject({ Ana: "turn", Ben: "done", Chloé: "none" });
  });

  it("ranks by points after the round", () => {
    const rows = boardRows(signalBoard(viewAt(4), demoSeats));
    expect(rows.map((row) => row.name)).toEqual(["Ana", "Ben", "Chloé", "Dev", "Emi"]);
  });
});
