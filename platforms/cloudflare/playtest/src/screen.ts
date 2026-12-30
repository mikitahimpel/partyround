import { Effect, Stream, SubscriptionRef } from "effect";
import {
  DisplaySocket,
  initialDisplaySession,
  transitionDisplaySession,
  type DisplayKey,
  type DisplaySessionState,
  type GameDisplayView,
} from "@partyround/client-session";
import type { AnyGameDefinition, DisplayView } from "@partyround/game-sdk";
import { during, PlaytestFailed } from "./playtest-failed";
import { SETTLE_TIMEOUT } from "./seat";

/** The TV in the room: what the big screen shows, as the display page receives it. */
export interface Screen<G extends AnyGameDefinition> {
  readonly until: (
    what: string,
    holds: (view: DisplayView<GameDisplayView<G>>) => boolean,
  ) => Effect.Effect<DisplayView<GameDisplayView<G>>, PlaytestFailed>;
}

const shownView = <View>(state: DisplaySessionState<View>): DisplayView<View> | null =>
  state.screen._tag === "Showing" ? state.screen.view : null;

/** Opens a paired TV's socket and follows its screen for the rest of the scope. */
export const watch = Effect.fn("Playtest.watch")(function* <G extends AnyGameDefinition>(
  game: G,
  key: DisplayKey,
) {
  type View = GameDisplayView<G>;
  const sockets = yield* DisplaySocket;
  const inputs = yield* sockets.connect(game, key);
  const state = yield* SubscriptionRef.make(initialDisplaySession<View>());
  yield* inputs.pipe(
    Stream.scan(initialDisplaySession<View>, transitionDisplaySession),
    Stream.runForEach((next) => SubscriptionRef.set(state, next)),
    Effect.forkScoped,
  );

  const until = (what: string, holds: (view: DisplayView<View>) => boolean) =>
    SubscriptionRef.changes(state).pipe(
      Stream.map(shownView),
      Stream.filter((view): view is DisplayView<View> => view !== null && holds(view)),
      Stream.runHead,
      Effect.flatMap(Effect.fromOption),
      Effect.timeoutOrElse({
        duration: SETTLE_TIMEOUT,
        orElse: () =>
          SubscriptionRef.get(state).pipe(
            Effect.flatMap((last) => {
              const shown = JSON.stringify(shownView(last))?.slice(0, 400);
              const message = `the TV never showed ${what}; it shows ${shown}`;
              return Effect.fail(new PlaytestFailed({ message }));
            }),
          ),
      }),
      during(`the TV waiting for ${what}`),
    );

  return { until } satisfies Screen<G>;
});
