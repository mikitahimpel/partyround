import { Effect, Schema, Stream } from "effect";

export class WakeLockRefused extends Schema.TaggedError<WakeLockRefused>()("WakeLockRefused", {
  message: Schema.String,
}) {}

export class FullscreenRefused extends Schema.TaggedError<FullscreenRefused>()(
  "FullscreenRefused",
  { message: Schema.String },
) {}

const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

const requestWakeLock = Effect.tryPromise({
  try: () => navigator.wakeLock.request("screen"),
  catch: (cause) => new WakeLockRefused({ message: messageOf(cause) }),
});

const releaseWakeLock = (lock: WakeLockSentinel) => Effect.promise(() => lock.release());

const holdWakeLock = Effect.acquireRelease(requestWakeLock, releaseWakeLock).pipe(
  Effect.andThen(Effect.never),
  Effect.scoped,
);

const pageShown = Stream.fromEventListener(document, "visibilitychange").pipe(
  Stream.filter(() => document.visibilityState === "visible"),
);

/**
 * Keeps the screen from sleeping while the display is open. The browser drops the lock
 * whenever the page is hidden, so it is taken again each time the page shows. Browsers
 * without the Screen Wake Lock API (or that refuse it) simply let the screen sleep.
 */
export const keepScreenAwake: Effect.Effect<void> = Effect.suspend(() => {
  if (!("wakeLock" in navigator)) {
    return Effect.void;
  }
  return Stream.concat(Stream.make(undefined), pageShown).pipe(
    Stream.switchMap(() => Stream.fromEffect(holdWakeLock.pipe(Effect.ignore))),
    Stream.runDrain,
  );
});

const enterFullscreen = (element: Element) =>
  Effect.tryPromise({
    try: () => element.requestFullscreen(),
    catch: (cause) => new FullscreenRefused({ message: messageOf(cause) }),
  });

const exitFullscreen = Effect.tryPromise({
  try: () => document.exitFullscreen(),
  catch: (cause) => new FullscreenRefused({ message: messageOf(cause) }),
});

/** Fills the screen with the display, or gives the window back. */
export const toggleFullscreen = (element: Element): Effect.Effect<void, FullscreenRefused> =>
  Effect.suspend(() =>
    document.fullscreenElement === null ? enterFullscreen(element) : exitFullscreen,
  );
