import { describe, expect, it } from "vitest";
import {
  isCompleteRoomCode,
  normalizeRoomCode,
  PaletteEvent,
  PaletteState,
  transition,
} from "./palette-machine";

function run(...events: ReadonlyArray<PaletteEvent>): PaletteState {
  return events.reduce(transition, PaletteState.Closed());
}

describe("palette machine", () => {
  it("opens and closes with the shortcut", () => {
    expect(run(PaletteEvent.Toggled())).toEqual(PaletteState.Browsing({ query: "" }));
    expect(run(PaletteEvent.Toggled(), PaletteEvent.Toggled())).toEqual(PaletteState.Closed());
  });

  it("opens from the header button without closing an open palette", () => {
    const browsing = PaletteState.Browsing({ query: "" });
    expect(run(PaletteEvent.Opened())).toEqual(browsing);
    const query = PaletteEvent.QueryChanged({ query: "quiz" });
    const opened = run(PaletteEvent.Opened(), query, PaletteEvent.Opened());
    expect(opened).toEqual(PaletteState.Browsing({ query: "quiz" }));
  });

  it("keeps the query while browsing and ignores it when closed", () => {
    const query = PaletteEvent.QueryChanged({ query: "quiz" });
    expect(run(PaletteEvent.Toggled(), query)).toEqual(PaletteState.Browsing({ query: "quiz" }));
    expect(run(query)).toEqual(PaletteState.Closed());
  });

  it("enters a room code on its own page and normalizes it", () => {
    const state = run(
      PaletteEvent.Toggled(),
      PaletteEvent.JoinRequested(),
      PaletteEvent.CodeChanged({ code: "ab-c d2 3xyz" }),
    );
    expect(state).toEqual(PaletteState.JoiningRoom({ code: "ABCD23" }));
  });

  it("steps back one page at a time", () => {
    const joining = run(PaletteEvent.Toggled(), PaletteEvent.JoinRequested());
    const browsing = transition(joining, PaletteEvent.BackRequested());
    expect(browsing).toEqual(PaletteState.Browsing({ query: "" }));
    expect(transition(browsing, PaletteEvent.BackRequested())).toEqual(PaletteState.Closed());
  });

  it("closes from any page when dismissed", () => {
    const joining = run(PaletteEvent.Toggled(), PaletteEvent.JoinRequested());
    expect(transition(joining, PaletteEvent.Dismissed())).toEqual(PaletteState.Closed());
  });
});

describe("room codes", () => {
  it("accepts six characters", () => {
    expect(normalizeRoomCode("abcdefgh")).toBe("ABCDEF");
    expect(isCompleteRoomCode("ABCDE")).toBe(false);
    expect(isCompleteRoomCode("ABCDEF")).toBe(true);
  });
});
