import { Schema } from "effect";
import { RoomPack } from "@partyround/schema";
import { RejectionReason } from "../rejection";
import { makeRoomEventSchema, type RoomEvent } from "../room/room-event";
import type { RoomState } from "../room/room-state";
import { makeRoomViewSchema } from "../room/room-view";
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
    Rejected: { reason: ServerRejectionReason, message: Schema.String },
    Switched: { mode: Schema.String },
    PackLoaded: { pack: RoomPack },
  });

export type ServerMessage<View, Event> =
  | { readonly _tag: "Snapshot"; readonly room: RoomState<View> }
  | { readonly _tag: "Event"; readonly event: RoomEvent<Event> }
  | {
      readonly _tag: "Rejected";
      readonly reason: ServerRejectionReason;
      readonly message: string;
    }
  // The room moved on to another game: reload the room and reconnect with that game's codecs.
  | { readonly _tag: "Switched"; readonly mode: string }
  // The host loaded a pack for the next game: the lobby names it without reloading the room.
  | { readonly _tag: "PackLoaded"; readonly pack: RoomPack };
