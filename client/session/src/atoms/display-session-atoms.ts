import { Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import type { AnyGameDefinition } from "@partyround/game-sdk";
import type { DisplayKey } from "../display/display-credentials";
import {
  endsDisplayLink,
  initialDisplaySession,
  transitionDisplaySession,
} from "../display/display-session-machine";
import type { DisplaySessionState, GameDisplayView } from "../display/display-session-state";
import { DisplaySocket } from "../socket/display-socket";
import { displayRuntime } from "./display-runtime";

export const makeDisplaySessionAtoms = <G extends AnyGameDefinition>(game: G) => {
  type State = DisplaySessionState<GameDisplayView<G>>;
  const initial = initialDisplaySession<GameDisplayView<G>>;

  // A revoked or switched display stops reading, so the socket closes instead of redialling a
  // room that refuses it or now plays another game.
  const sessionResult = Atom.family((key: DisplayKey) =>
    displayRuntime.atom(
      Stream.unwrap(DisplaySocket.use((socket) => socket.connect(game, key))).pipe(
        Stream.takeUntil(endsDisplayLink),
        Stream.scan(initial, transitionDisplaySession),
      ),
    ),
  );

  const session = Atom.family((key: DisplayKey) =>
    Atom.map(sessionResult(key), (result): State => AsyncResult.getOrElse(result, initial)),
  );

  const connection = Atom.family((key: DisplayKey) =>
    Atom.map(session(key), (state) => state.connection),
  );

  const screen = Atom.family((key: DisplayKey) => Atom.map(session(key), (state) => state.screen));

  return { session, connection, screen };
};
