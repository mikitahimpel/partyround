import { Data, type Option } from "effect";
import type { RoomEvent, RoomState, ServerMessage } from "@partyround/game-core";
import type { ConnectionEvent, ConnectionState } from "../connection/connection-state";
import type { ActionRejected } from "./session-errors";

export type RoomSessionState<View, Event> = Data.TaggedEnum<{
  Joining: {};
  Live: {
    readonly room: RoomState<View>;
    readonly lastEvent: Option.Option<RoomEvent<Event>>;
    readonly rejection: Option.Option<ActionRejected>;
  };
}>;

interface RoomSessionStateDefinition extends Data.TaggedEnum.WithGenerics<2> {
  readonly taggedEnum: RoomSessionState<this["A"], this["B"]>;
}

export const RoomSessionState = Data.taggedEnum<RoomSessionStateDefinition>();

export type SessionInput<View, Event> = Data.TaggedEnum<{
  Connection: { readonly event: ConnectionEvent };
  Server: { readonly message: ServerMessage<View, Event> };
  Dismiss: {};
}>;

interface SessionInputDefinition extends Data.TaggedEnum.WithGenerics<2> {
  readonly taggedEnum: SessionInput<this["A"], this["B"]>;
}

export const SessionInput = Data.taggedEnum<SessionInputDefinition>();

export interface SessionState<View, Event> {
  readonly connection: ConnectionState;
  readonly room: RoomSessionState<View, Event>;
}
