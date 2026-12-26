import { describe, expect, it } from "@effect/vitest";
import { boardRows } from "@partyround/tv-ui/model";
import { demoSeats } from "@partyround/tv-ui/demo";

import { whoAmIBoard } from "./board.ts";
import { whoAmIDemo } from "./demo.ts";

const viewAt = (beat: number) => whoAmIDemo[beat]!(0);

describe("who am i board", () => {
  it("marks who has written while roles are written", () => {
    const marks = boardRows(whoAmIBoard(viewAt(0), demoSeats)).map((row) => row.mark);
    expect(marks).toEqual(["done", "done", "none", "none", "none"]);
  });

  it("marks guessed players and whose turn it is", () => {
    const marks = boardRows(whoAmIBoard(viewAt(3), demoSeats)).map((row) => row.mark);
    expect(marks).toEqual(["done", "done", "turn", "none", "none"]);
  });

  it("never shows a name that was not guessed while guessing", () => {
    const view = viewAt(3);
    const leaked = view.roles.filter((role) => !role.isGuessed && role.name !== null);
    expect(leaked).toEqual([]);
  });
});
