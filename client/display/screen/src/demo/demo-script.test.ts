import { describe, expect, it } from "@effect/vitest";
import { GameModeId } from "@partyround/schema";
import { Duration, Effect, Fiber, Stream } from "effect";
import { TestClock } from "effect/testing";

import { playDemo } from "./demo-display.ts";
import { demoScript } from "./demo-script.ts";

const NOW = 1_000_000;

const screens = demoScript.map((beat) => beat.show(NOW));

const stageTags = screens.flatMap((screen) =>
  screen._tag === "InRoom" ? [`${screen.stage._tag}`] : [],
);

const gameTags = screens.flatMap((screen) =>
  screen._tag === "InRoom" && screen.stage._tag === "Playing" ? [screen.stage.game.mode] : [],
);

describe("demo script", () => {
  it("covers every screen a live TV can show", () => {
    const tags = new Set(screens.map((screen) => screen._tag));
    expect([...tags].sort()).toEqual(["CodeExpired", "InRoom", "Pairing", "Revoked", "Starting"]);
    expect(new Set(stageTags)).toEqual(
      new Set(["Lobby", "Starting", "Playing", "Finished", "Waiting"]),
    );
  });

  it("plays a whole game of each mode", () => {
    expect(new Set(gameTags)).toEqual(new Set(GameModeId.literals));
  });

  it("shows a dropped connection before a podium", () => {
    const connections = screens.flatMap((screen) =>
      screen._tag === "InRoom" ? [screen.connection._tag] : [],
    );
    expect(connections).toContain("Reconnecting");
    expect(connections).toContain("Closed");
  });

  it.effect("holds each beat, then loops", () =>
    Effect.gen(function* () {
      const twoLoops = demoScript.length * 2;
      const fiber = yield* playDemo(demoScript).pipe(
        Stream.take(twoLoops),
        Stream.runCollect,
        Effect.forkChild,
      );
      for (const beat of [...demoScript, ...demoScript]) {
        yield* TestClock.adjust(beat.hold);
      }
      const played = yield* Fiber.join(fiber);
      expect(played).toHaveLength(twoLoops);
      expect(played[demoScript.length]?._tag).toBe(played[0]?._tag);
    }),
  );
});

describe("demo countdown", () => {
  it("ends the countdown beat as the count runs out, so it never shows zero", () => {
    for (const beat of demoScript) {
      const screen = beat.show(NOW);
      if (screen._tag === "InRoom" && screen.stage._tag === "Starting") {
        expect(Duration.toMillis(beat.hold)).toBe(screen.stage.startsAt - NOW);
      }
    }
  });
});
