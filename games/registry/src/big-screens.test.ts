import { Schema } from "effect";
import { describe, expect, it } from "vitest";
import { GameModeId } from "@partyround/schema";
import { bigScreens } from "./big-screens";
import { games } from "./games";

describe("big screens", () => {
  it.each(GameModeId.literals)("registers a big screen for %s", (mode) => {
    expect(bigScreens[mode]).toBeDefined();
    const read = bigScreens[mode].use((entryMode, game, bigScreen) => ({
      entryMode,
      game,
      title: bigScreen.title,
      beats: bigScreen.demo.length,
    }));
    expect(read.entryMode).toBe(mode);
    expect(read.game).toBe(games[mode]);
    expect(read.title).not.toBe("");
    expect(read.beats).toBeGreaterThan(0);
  });

  it("covers every registered game and nothing else", () => {
    expect(Object.keys(bigScreens).sort()).toEqual(Object.keys(games).sort());
  });

  it.each(GameModeId.literals)("plays demo beats of %s that its display view accepts", (mode) => {
    const valid = bigScreens[mode].use((_, game, bigScreen) => {
      const isView = Schema.is(game.schemas.displayView);
      return bigScreen.demo.every((beat) => isView(beat(0)));
    });
    expect(valid).toBe(true);
  });
});
