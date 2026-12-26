import { Clock, Stream } from "effect";
import { Atom } from "effect/reactivity";

import { appConfig } from "../config/app-config.ts";
import {
  type DisplayMode,
  type DisplayModeEvent,
  modeOfName,
  transitionMode,
} from "../display/display-mode.ts";

const CLOCK_TICK = "250 millis";

const modeState = Atom.make<DisplayMode>(modeOfName(appConfig.startsIn)).pipe(Atom.keepAlive);

/** Read for the current mode; write a `DisplayModeEvent` to move between live and demo. */
export const displayModeAtom = Atom.writable(
  (get) => get(modeState),
  (context, event: DisplayModeEvent) =>
    context.set(modeState, transitionMode(context.get(modeState), event)),
);

export const nowAtom = Atom.make(
  Stream.tick(CLOCK_TICK).pipe(Stream.mapEffect(() => Clock.currentTimeMillis)),
);
