import { Clock, Effect, Layer, Queue, Ref, Stream } from "effect";

import type { DisplayEvent } from "../display-event.ts";
import { DisplaySource } from "../display-source.ts";
import { type FixtureStep, fixtureScript, pairingOffered } from "./fixture-script.ts";

const REQUESTED_PAIRING_CODES = ["R3XD", "N8VB", "J5TC"] as const;

function emitStep(step: FixtureStep): Stream.Stream<DisplayEvent> {
  const event = Stream.fromEffect(Effect.map(Clock.currentTimeMillis, step.event));
  const hold = Stream.fromEffect(Effect.sleep(step.hold)).pipe(Stream.drain);
  return Stream.concat(event, hold);
}

export function playScript(script: ReadonlyArray<FixtureStep>): Stream.Stream<DisplayEvent> {
  return Stream.fromIterable(script).pipe(Stream.flatMap(emitStep), Stream.forever);
}

function requestedCode(requestCount: number) {
  const index = requestCount % REQUESTED_PAIRING_CODES.length;
  return REQUESTED_PAIRING_CODES[index];
}

const make = Effect.gen(function* () {
  const requested = yield* Queue.unbounded<DisplayEvent>();
  const requestCount = yield* Ref.make(0);

  const requestPairingCode = Effect.fn("FixtureDisplaySource.requestPairingCode")(function* () {
    const count = yield* Ref.getAndUpdate(requestCount, (current) => current + 1);
    const nowMs = yield* Clock.currentTimeMillis;
    yield* Queue.offer(requested, pairingOffered(requestedCode(count), nowMs));
  });

  return DisplaySource.of({
    events: Stream.merge(playScript(fixtureScript), Stream.fromQueue(requested)),
    requestPairingCode: requestPairingCode(),
  });
});

export const FixtureDisplaySourceLive = Layer.effect(DisplaySource, make);
