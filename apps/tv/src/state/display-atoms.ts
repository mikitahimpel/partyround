import { AsyncResult, Atom } from "effect/reactivity";
import { Clock, Effect, Stream } from "effect";

import { DisplaySource } from "../display/display-source.ts";
import { DisplaySourceLayer } from "../display/display-source-layer.ts";
import { transition } from "../display/display-machine.ts";
import { DisplayState, initialDisplayState } from "../display/display-state.ts";

const CLOCK_TICK = "250 millis";

export const displayRuntime = Atom.runtime(DisplaySourceLayer);

const displayEvents = Stream.unwrap(DisplaySource.use((source) => Effect.succeed(source.events)));

const machineAtom = Atom.keepAlive(
  displayRuntime.atom(
    Stream.scan(displayEvents, () => initialDisplayState, transition),
    {
      initialValue: initialDisplayState,
    },
  ),
);

const disconnected = DisplayState.cases.Disconnected.make({});

/** The screen to show: the machine's state, or Disconnected once the source fails. */
export const displayStateAtom = Atom.make((get) =>
  AsyncResult.match(get(machineAtom), {
    onInitial: () => initialDisplayState,
    onSuccess: ({ value }) => value,
    onFailure: () => disconnected,
  }),
);

export const nowAtom = Atom.make(
  Stream.tick(CLOCK_TICK).pipe(Stream.mapEffect(() => Clock.currentTimeMillis)),
);

export const requestPairingCodeAtom = displayRuntime.fn(() =>
  DisplaySource.use((source) => source.requestPairingCode),
);
