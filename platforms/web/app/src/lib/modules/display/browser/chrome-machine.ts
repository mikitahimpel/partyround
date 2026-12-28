import { Data } from "effect";

// Long enough to reach the Fullscreen button, short enough that the cursor is gone by the
// time the room looks at the screen.
export const CURSOR_IDLE_MS = 3_000;

/** Whether the cursor and the screen's own controls are on screen. */
export type ChromeState = Data.TaggedEnum<{
  Shown: { readonly since: number };
  Hidden: {};
}>;
export const ChromeState = Data.taggedEnum<ChromeState>();

export type ChromeEvent = Data.TaggedEnum<{
  PointerMoved: { readonly at: number };
  Tick: { readonly at: number };
}>;
export const ChromeEvent = Data.taggedEnum<ChromeEvent>();

const idleSince = (state: ChromeState, at: number) =>
  state._tag === "Shown" && at - state.since >= CURSOR_IDLE_MS;

export const initialChrome = (at: number): ChromeState => ChromeState.Shown({ since: at });

/** Any pointer movement shows the controls; a quiet pointer hides them again. */
export const transitionChrome = (state: ChromeState, event: ChromeEvent): ChromeState =>
  ChromeEvent.$match(event, {
    PointerMoved: ({ at }) => ChromeState.Shown({ since: at }),
    Tick: ({ at }) => (idleSince(state, at) ? ChromeState.Hidden() : state),
  });
