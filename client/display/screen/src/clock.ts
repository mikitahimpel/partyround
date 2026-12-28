import { Clock, Stream } from "effect";
import { Atom } from "effect/reactivity";

// Timers on a big screen are read from across a room; a quarter second keeps whole seconds honest.
const CLOCK_TICK = "250 millis";

export const nowAtom = Atom.make(
  Stream.tick(CLOCK_TICK).pipe(Stream.mapEffect(() => Clock.currentTimeMillis)),
);
