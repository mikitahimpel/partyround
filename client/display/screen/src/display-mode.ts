import { Data } from "effect";
import { Atom } from "effect/reactivity";

/** Whether the TV follows a real room or plays the built-in demo. */
export type DisplayMode = Data.TaggedEnum<{
  Live: {};
  Demo: {};
}>;
export const DisplayMode = Data.taggedEnum<DisplayMode>();

export type DisplayModeEvent = Data.TaggedEnum<{
  StartDemo: {};
  ExitDemo: {};
}>;
export const DisplayModeEvent = Data.taggedEnum<DisplayModeEvent>();

export const transitionMode = (_mode: DisplayMode, event: DisplayModeEvent): DisplayMode =>
  DisplayModeEvent.$match(event, {
    StartDemo: () => DisplayMode.Demo(),
    ExitDemo: () => DisplayMode.Live(),
  });

export const modeOfName = (name: "live" | "demo"): DisplayMode =>
  name === "demo" ? DisplayMode.Demo() : DisplayMode.Live();

/** Read for the current mode; write a `DisplayModeEvent` to move between live and demo. */
export const makeDisplayModeAtom = (initial: DisplayMode) => {
  const modeState = Atom.make<DisplayMode>(initial).pipe(Atom.keepAlive);
  return Atom.writable(
    (get) => get(modeState),
    (context, event: DisplayModeEvent) =>
      context.set(modeState, transitionMode(context.get(modeState), event)),
  );
};
