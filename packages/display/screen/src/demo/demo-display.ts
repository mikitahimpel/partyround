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

/** One beat of the demo as it looks at `at`, for stills in screenshots and design reviews. */
export const demoStillAt = (beat: number, at: number): TvScreen =>
  demoScript[beat]?.show(at) ?? TvScreen.Starting();

/** The fixture source: plays `demoScript` on a loop, with no server at all. */
export const demoScreenAtom = Atom.map(demoResult, (result) =>
  AsyncResult.getOrElse(result, () => TvScreen.Starting()),
);
