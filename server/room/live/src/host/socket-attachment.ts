import { Option, Schema } from "effect";
import { type Viewer, Viewer as Viewers } from "./room-connections";

// Sockets opened before protocol versions carry none: they are protocol 1.
const version = Schema.optional(Schema.Number);

export const SocketAttachment = Schema.TaggedUnion({
  Player: { userId: Schema.String, connectionId: Schema.String, version },
  Display: { displayId: Schema.String, connectionId: Schema.String, version },
});
export type SocketAttachment = typeof SocketAttachment.Type;

const decodeAttachment = Schema.decodeUnknownOption(SocketAttachment);

export const readAttachment = (raw: unknown): Option.Option<SocketAttachment> =>
  decodeAttachment(raw);

export const viewerOf = (attachment: SocketAttachment): Viewer =>
  attachment._tag === "Player"
    ? Viewers.Player({ playerId: attachment.userId })
    : Viewers.Display({ displayId: attachment.displayId });

export const isDisplay = (attachment: Option.Option<SocketAttachment>, displayId: string) =>
  Option.exists(attachment, (value) => value._tag === "Display" && value.displayId === displayId);

const FIRST_PROTOCOL_VERSION = 1;

export const versionOf = (attachment: SocketAttachment) =>
  attachment.version ?? FIRST_PROTOCOL_VERSION;
