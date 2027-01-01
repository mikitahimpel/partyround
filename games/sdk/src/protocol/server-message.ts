import { Data, Schema } from "effect";
import { RoomPack } from "@partyround/schema";
import { RejectionReason } from "../rejection";
import { RoomLobbyView } from "../room/room-meta";
import { makeRoomEventSchema, type RoomEvent } from "../room/room-event";
import type { RoomState } from "../room/room-state";
import { makeRoomViewSchema } from "../room/room-view";
import { RequestId } from "./client-message";
import { ProtocolReason } from "./protocol-error";

export const ServerRejectionReason = Schema.Union([RejectionReason, ProtocolReason]);
export type ServerRejectionReason = typeof ServerRejectionReason.Type;

export const makeServerMessageSchema = <
  View extends Schema.Top,
  Event extends Schema.Top,
>(schemas: {
  readonly view: View;
  readonly event: Event;
}) =>
  Schema.TaggedUnion({
    Snapshot: { room: makeRoomViewSchema(schemas.view) },
    Event: { event: makeRoomEventSchema(schemas.event) },
    Rejected: {
      reason: ServerRejectionReason,
      message: Schema.String,
      requestId: Schema.optional(RequestId),
    },
    Accepted: { requestId: RequestId },
    Switched: { mode: Schema.String },
    PackLoaded: { pack: RoomPack },
    Room: { room: RoomLobbyView },
  });

export type ServerMessage<View, Event> = Data.TaggedEnum<{
  Snapshot: { readonly room: RoomState<View> };
  Event: { readonly event: RoomEvent<Event> };
  // Only to the sender. It names the request it answers when the request named itself.
  Rejected: {
    readonly reason: ServerRejectionReason;
    readonly message: string;
    readonly requestId?: RequestId;
  };
  // Only to the sender of a request with an id, once the room has taken it.
  Accepted: { readonly requestId: RequestId };
  // The room moved on to another game: reload the room and reconnect with that game's codecs.
  Switched: { readonly mode: string };
  // The host loaded a pack for the next game: the lobby names it without reloading the room.
  PackLoaded: { readonly pack: RoomPack };
  // The room beside its games, only at protocol 2: who is in it, its scores, its topics.
  Room: { readonly room: RoomLobbyView };
}>;

interface ServerMessageDefinition extends Data.TaggedEnum.WithGenerics<2> {
  readonly taggedEnum: ServerMessage<this["A"], this["B"]>;
}

export const ServerMessage = Data.taggedEnum<ServerMessageDefinition>();
