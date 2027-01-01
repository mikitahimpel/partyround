import { Match, Option } from "effect";
import type { RoomEvent, RoomLobbyView, RoomState, ServerMessage } from "@partyround/game-sdk";
import type { RoomPack } from "@partyround/schema";
import { initialConnection, transitionConnection } from "../connection/connection-machine";
import { RoomSessionState, SessionInput, type SessionState } from "./room-session-state";
import { ActionRejected } from "./session-errors";

type Live<View, Event> = Extract<RoomSessionState<View, Event>, { _tag: "Live" }>;

const live = <View, Event>(room: RoomState<View>): Live<View, Event> =>
  RoomSessionState.Live({ room, lastEvent: Option.none(), rejection: Option.none() }) as Live<
    View,
    Event
  >;

// A rejection answers the sender's last action; the next snapshot supersedes it.
const withSnapshot = <View, Event>(
  state: RoomSessionState<View, Event>,
  room: RoomState<View>,
): RoomSessionState<View, Event> =>
  state._tag === "Live" ? { ...state, room, rejection: Option.none() } : live<View, Event>(room);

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

// A switched room is done with this game: frames still in flight for it are dropped.
export const transitionRoomSession = <View, Event>(
  state: RoomSessionState<View, Event>,
  message: ServerMessage<View, Event>,
): RoomSessionState<View, Event> => {
  if (state._tag === "Switched") return state;
  return Match.valueTags(message, {
    Snapshot: ({ room }) => withSnapshot(state, room),
    Event: ({ event }) => withEvent(state, event),
    Rejected: ({ reason, message: text }) =>
      withRejection(state, new ActionRejected({ reason, message: text })),
    Switched: ({ mode }) => RoomSessionState.Switched({ mode }),
    // Settles the sender's request in RoomSocket; the room itself arrived in the snapshot.
    Accepted: () => state,
    PackLoaded: () => state,
    Room: () => state,
  });
};

const loadedPackAfter = <View, Event>(
  current: Option.Option<RoomPack>,
  message: ServerMessage<View, Event>,
): Option.Option<RoomPack> => (message._tag === "PackLoaded" ? Option.some(message.pack) : current);

const lobbyAfter = <View, Event>(
  current: Option.Option<RoomLobbyView>,
  message: ServerMessage<View, Event>,
): Option.Option<RoomLobbyView> => (message._tag === "Room" ? Option.some(message.room) : current);

export const transitionSession = <View, Event>(
  state: SessionState<View, Event>,
  input: SessionInput<View, Event>,
): SessionState<View, Event> =>
  SessionInput.$match(input, {
    Connection: ({ event }) => ({
      ...state,
      connection: transitionConnection(state.connection, event),
    }),
    Server: ({ message }) => ({
      ...state,
      room: transitionRoomSession(state.room, message),
      loadedPack: loadedPackAfter(state.loadedPack, message),
      lobby: lobbyAfter(state.lobby, message),
    }),
  });

export const initialSession = <View, Event>(): SessionState<View, Event> => ({
  connection: initialConnection,
  room: RoomSessionState.Joining(),
  loadedPack: Option.none(),
  lobby: Option.none(),
});
