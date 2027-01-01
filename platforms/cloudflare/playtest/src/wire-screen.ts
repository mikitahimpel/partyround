import { Effect, Stream, SubscriptionRef } from "effect";
import { during, PlaytestFailed } from "./playtest-failed";
import { SETTLE_TIMEOUT } from "./seat";

/** A frame as the socket delivered it, parsed from JSON. */
export type Frame = { readonly _tag: string } & Record<string, unknown>;

/**
 * A screen that keeps every frame its socket receives, whatever the game: it checks what a TV
 * is sent across games, where `watch` decodes one game's screen.
 */
export interface WireScreen {
  readonly frames: Effect.Effect<ReadonlyArray<Frame>>;
  /** How many frames it has heard: a mark to wait for what comes after. */
  readonly heard: Effect.Effect<number>;
  /** Waits for a frame that `holds`, among those heard from `since` on. */
  readonly until: (
    what: string,
    holds: (frame: Frame) => boolean,
    since?: number,
  ) => Effect.Effect<Frame, PlaytestFailed>;
}

/** Opens `url` for the rest of the scope and keeps what it hears. */
export const listen = Effect.fn("Playtest.listen")(function* (name: string, url: string) {
  const heard = yield* SubscriptionRef.make<ReadonlyArray<Frame>>([]);
  const keep = (data: unknown) =>
    Effect.runSync(SubscriptionRef.update(heard, (all) => [...all, JSON.parse(String(data))]));
  yield* Effect.acquireRelease(
    Effect.callback<WebSocket, PlaytestFailed>((resume) => {
      const socket = new WebSocket(url);
      socket.onmessage = (event) => keep(event.data);
      socket.onopen = () => resume(Effect.succeed(socket));
      socket.onerror = () =>
        resume(Effect.fail(new PlaytestFailed({ message: `${name} could not open ${url}` })));
    }),
    (socket) => Effect.sync(() => socket.close()),
  );

  const until = (what: string, holds: (frame: Frame) => boolean, since = 0) =>
    SubscriptionRef.changes(heard).pipe(
      Stream.map((all) => all.slice(since).find(holds)),
      Stream.filter((frame): frame is Frame => frame !== undefined),
      Stream.runHead,
      Effect.flatMap(Effect.fromOption),
      Effect.timeoutOrElse({
        duration: SETTLE_TIMEOUT,
        orElse: () =>
          SubscriptionRef.get(heard).pipe(
            Effect.flatMap((all) => {
              const last = JSON.stringify(all.slice(-3)).slice(0, 400);
              const message = `${name} never heard ${what}; last heard ${last}`;
              return Effect.fail(new PlaytestFailed({ message }));
            }),
          ),
      }),
      during(`${name} waiting for ${what}`),
    );

  const frames = SubscriptionRef.get(heard);
  const count = Effect.map(frames, (all) => all.length);
  return { frames, heard: count, until } satisfies WireScreen;
});
