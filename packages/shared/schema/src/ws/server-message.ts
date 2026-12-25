import { Schema } from "effect";

export const SyncMessage = Schema.Struct({
  type: Schema.Literal("sync"),
  entity: Schema.String,
  action: Schema.Literals(["insert", "update", "delete"]),
  data: Schema.Unknown,
});
export type SyncMessage = typeof SyncMessage.Type;

export const AckMessage = Schema.Struct({
  type: Schema.Literal("ack"),
  transactionId: Schema.String,
});
export type AckMessage = typeof AckMessage.Type;

export const AiChatMessage = Schema.Struct({
  type: Schema.Literal("ai-chat"),
  content: Schema.String,
  role: Schema.Literal("assistant"),
});
export type AiChatMessage = typeof AiChatMessage.Type;

export const ErrorMessage = Schema.Struct({
  type: Schema.Literal("error"),
  code: Schema.String,
  message: Schema.String,
  action: Schema.optional(Schema.String),
});
export type ErrorMessage = typeof ErrorMessage.Type;

export const ServerMessage = Schema.Union([SyncMessage, AckMessage, AiChatMessage, ErrorMessage]);
export type ServerMessage = typeof ServerMessage.Type;
