import { Match, Option } from "effect";
import type { RoomEvent, RoomState, ServerMessage } from "@partyround/game-core";
import { initialConnection, transitionConnection } from "../connection/connection-machine";
import { RoomSessionState, SessionInput, type SessionState } from "./room-session-state";
import { ActionRejected } from "./session-errors";

type Live<View, Event> = Extract<RoomSessionState<View, Event>, { _tag: "Live" }>;

const live = <View, Event>(room: RoomState<View>): Live<View, Event> =>
  RoomSessionState.Live({ room, lastEvent: Option.none(), rejection: Option.none() }) as Live<
    View,
    Event
  >;

const withSnapshot = <View, Event>(
  state: RoomSessionState<View, Event>,
  room: RoomState<View>,
): RoomSessionState<View, Event> =>
  state._tag === "Live" ? { ...state, room } : live<View, Event>(room);

// Before the first snapshot there is no room to attach an event or a rejection to.
const withEvent = <View, Event>(
  state: RoomSessionState<View, Event>,
  event: RoomEvent<Event>,
): RoomSessionState<View, Event> =>
  state._tag === "Live" ? { ...state, lastEvent: Option.some(event) } : state;

const withRejection = <View, Event>(
  state: RoomSessionState<View, Event>,
  rejection: ActionRejected,
): RoomSessionState<View, Event> =>
  state._tag === "Live" ? { ...state, rejection: Option.some(rejection) } : state;

const dismissed = <View, Event>(
  state: RoomSessionState<View, Event>,
): RoomSessionState<View, Event> =>
  state._tag === "Live" ? { ...state, rejection: Option.none() } : state;

export const transitionRoomSession = <View, Event>(
  state: RoomSessionState<View, Event>,
  message: ServerMessage<View, Event>,
): RoomSessionState<View, Event> =>
  Match.valueTags(message, {
    Snapshot: ({ room }) => withSnapshot(state, room),
    Event: ({ event }) => withEvent(state, event),
    Rejected: ({ reason, message: text }) =>
      withRejection(state, new ActionRejected({ reason, message: text })),
  });

export const transitionSession = <View, Event>(
  state: SessionState<View, Event>,
  input: SessionInput<View, Event>,
): SessionState<View, Event> =>
  SessionInput.$match(input, {
    Connection: ({ event }) => ({
      ...state,
      connection: transitionConnection(state.connection, event),
    }),
    Server: ({ message }) => ({ ...state, room: transitionRoomSession(state.room, message) }),
    Dismiss: () => ({ ...state, room: dismissed(state.room) }),
  });

export const initialSession = <View, Event>(): SessionState<View, Event> => ({
  connection: initialConnection,
  room: RoomSessionState.Joining(),
});
