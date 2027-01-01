import { Match, Option } from "effect";
import type { DisplayEvent } from "@partyround/game-sdk";
import { initialConnection, transitionConnection } from "../connection/connection-machine";
import { CloseReason, ConnectionEvent } from "../connection/connection-state";
import { LinkInput } from "../socket/link-input";
import {
  DisplayScreen,
  type DisplaySessionInput,
  type DisplaySessionState,
} from "./display-session-state";

const revoked = <View>(state: DisplaySessionState<View>): DisplaySessionState<View> => ({
  ...state,
  connection: transitionConnection(
    state.connection,
    ConnectionEvent.Close({ reason: CloseReason.Revoked() }),
  ),
  screen: DisplayScreen.Revoked(),
});

// Once revoked the display shows nothing of the room again, even if a late frame arrives.
const withEvent = <View>(
  state: DisplaySessionState<View>,
  event: DisplayEvent<View>,
): DisplaySessionState<View> => {
  if (state.screen._tag === "Revoked") return state;
  return Match.valueTags(event, {
    Snapshot: ({ view }) => ({ ...state, screen: DisplayScreen.Showing({ view }) }),
    Revoked: () => revoked(state),
    Switched: ({ mode }) => ({ ...state, screen: DisplayScreen.Switched({ mode }) }),
    Room: ({ room }) => ({ ...state, lobby: Option.some(room) }),
  });
};

export const transitionDisplaySession = <View>(
  state: DisplaySessionState<View>,
  input: DisplaySessionInput<View>,
): DisplaySessionState<View> =>
  LinkInput.$match(input, {
    Connection: ({ event }) => ({
      ...state,
      connection: transitionConnection(state.connection, event),
    }),
    Server: ({ message }) => withEvent(state, message),
  });

export const isRevokedInput = <View>(input: DisplaySessionInput<View>) =>
  input._tag === "Server" && input.message._tag === "Revoked";

// Both end the link: a revoked display must not redial, a switched one redials as another game.
export const endsDisplayLink = <View>(input: DisplaySessionInput<View>) =>
  input._tag === "Server" &&
  (input.message._tag === "Revoked" || input.message._tag === "Switched");

export const initialDisplaySession = <View>(): DisplaySessionState<View> => ({
  connection: initialConnection,
  screen: DisplayScreen.Waiting(),
  lobby: Option.none(),
});
