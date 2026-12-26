import { Clock, Effect, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";

import { TvScreen } from "../tv-screen.ts";
import { type DemoBeat, demoScript } from "./demo-script.ts";

// Long enough to read a screen from the sofa, short enough that a full loop stays watchable.
export const DEMO_BEAT = "6 seconds";

const playBeat = (beat: DemoBeat): Stream.Stream<TvScreen> => {
  const screen = Stream.fromEffect(Effect.map(Clock.currentTimeMillis, beat));
  const hold = Stream.fromEffect(Effect.sleep(DEMO_BEAT)).pipe(Stream.drain);
  return Stream.concat(screen, hold);
};

export const playDemo = (script: ReadonlyArray<DemoBeat>): Stream.Stream<TvScreen> =>
  Stream.fromIterable(script).pipe(Stream.flatMap(playBeat), Stream.forever);

const demoResult = Atom.make(playDemo(demoScript));

/** The fixture source: plays `demoScript` on a loop, with no server at all. */
export const demoScreenAtom = Atom.map(demoResult, (result) =>
  AsyncResult.getOrElse(result, () => TvScreen.Starting()),
);
