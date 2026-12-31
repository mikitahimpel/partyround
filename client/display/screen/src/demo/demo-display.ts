import { Clock, Effect, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";

import { TvScreen } from "../tv-screen.ts";
import { type DemoBeat, demoScript } from "./demo-script.ts";

const playBeat = (beat: DemoBeat): Stream.Stream<TvScreen> => {
  const screen = Stream.fromEffect(Effect.map(Clock.currentTimeMillis, beat.show));
  const hold = Stream.fromEffect(Effect.sleep(beat.hold)).pipe(Stream.drain);
  return Stream.concat(screen, hold);
};

export const playDemo = (script: ReadonlyArray<DemoBeat>): Stream.Stream<TvScreen> =>
  Stream.fromIterable(script).pipe(Stream.flatMap(playBeat), Stream.forever);

const demoResult = Atom.make(playDemo(demoScript));

/**
 * One beat of the demo as it looks at `at`, for stills in screenshots and design reviews. Past
 * the end it wraps, the way the loop does.
 */
export const demoStillAt = (beat: number, at: number): TvScreen =>
  demoScript[beat % demoScript.length]?.show(at) ?? TvScreen.Starting();

// Before the first beat plays, the demo already shows its opening lobby, never "Setting up".
const OPENING_AT = 0;

/** The fixture source: plays `demoScript` on a loop, with no server at all. */
export const demoScreenAtom = Atom.map(demoResult, (result) =>
  AsyncResult.getOrElse(result, () => demoStillAt(0, OPENING_AT)),
);
