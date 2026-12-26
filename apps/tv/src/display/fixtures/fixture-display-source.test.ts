import { describe, expect, it } from "@effect/vitest";
import { Effect, Fiber, Schema, Stream } from "effect";
import { TestClock } from "effect/testing";

import { DisplayEvent } from "../display-event.ts";
import { DisplaySource } from "../display-source.ts";
import { transition } from "../display-machine.ts";
import { initialDisplayState } from "../display-state.ts";
import { FixtureDisplaySourceLive, playScript } from "./fixture-display-source.ts";
import { fixtureScript } from "./fixture-script.ts";

const LONG_ENOUGH = "10 minutes";
const decodeEvent = Schema.decodeUnknownResult(DisplayEvent);

function playOnce() {
  return Effect.gen(function* () {
    const fiber = yield* playScript(fixtureScript).pipe(
      Stream.take(fixtureScript.length),
      Stream.runCollect,
      Effect.forkChild,
    );
    yield* TestClock.adjust(LONG_ENOUGH);
    return yield* Fiber.join(fiber);
  });
}

describe("fixture display source", () => {
  it.effect("emits events that decode as the display protocol", () =>
    Effect.gen(function* () {
      const events = yield* playOnce();
      const decoded = events.map((event) => decodeEvent(JSON.parse(JSON.stringify(event))));
      expect(decoded.every((result) => result._tag === "Success")).toBe(true);
    }),
  );

  it.effect("drives the machine through every screen", () =>
    Effect.gen(function* () {
      const events = yield* playOnce();
      const states = events.map((_, index) =>
        events.slice(0, index + 1).reduce(transition, initialDisplayState),
      );
      const tags = new Set(states.map((state) => state._tag));
      expect([...tags].sort()).toEqual(
        [
          "AwaitingCode",
          "Lobby",
          "Pairing",
          "PairingExpired",
          "Playing",
          "Podium",
          "Reveal",
          "Scoreboard",
        ].sort(),
      );
    }),
  );

  it.effect("answers a pairing code request with a fresh code", () =>
    Effect.gen(function* () {
      const source = yield* DisplaySource;
      const fiber = yield* source.events.pipe(
        Stream.filter((event) => event._tag === "PairingOffered"),
        Stream.take(2),
        Stream.runCollect,
        Effect.forkChild,
      );
      yield* Effect.yieldNow;
      yield* source.requestPairingCode;
      const offers = yield* Fiber.join(fiber);
      const codes = offers.map((event) => (event._tag === "PairingOffered" ? event.code : ""));
      expect(codes).toContain("R3XD");
    }).pipe(Effect.provide(FixtureDisplaySourceLive)),
  );
});
