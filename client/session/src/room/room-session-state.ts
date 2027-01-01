import { Data, type Option } from "effect";
import type { RoomEvent, RoomLobbyView, RoomState, ServerMessage } from "@partyround/game-sdk";
import type { RoomPack } from "@partyround/schema";
import type { ConnectionState } from "../connection/connection-state";
import { LinkInput } from "../socket/link-input";
import type { ActionRejected } from "./session-errors";

export type RoomSessionState<View, Event> = Data.TaggedEnum<{
  Joining: {};
  Live: {
    readonly room: RoomState<View>;
    readonly lastEvent: Option.Option<RoomEvent<Event>>;
    readonly rejection: Option.Option<ActionRejected>;
  };
  // The room moved on to another game; the page reloads the room and joins that game.
  Switched: { readonly mode: string };
}>;

interface RoomSessionStateDefinition extends Data.TaggedEnum.WithGenerics<2> {
  readonly taggedEnum: RoomSessionState<this["A"], this["B"]>;
}

export const RoomSessionState = Data.taggedEnum<RoomSessionStateDefinition>();

export type SessionInput<View, Event> = LinkInput<ServerMessage<View, Event>>;

export const SessionInput = LinkInput;

export interface SessionState<View, Event> {
  readonly connection: ConnectionState;
  readonly room: RoomSessionState<View, Event>;
  // The pack the host loaded while this session was open; the room's record names the one
  // loaded before it.
  readonly loadedPack: Option.Option<RoomPack>;
  // The room beside its games (members, scores, topics), once it first told this session.
  readonly lobby: Option.Option<RoomLobbyView>;
}
