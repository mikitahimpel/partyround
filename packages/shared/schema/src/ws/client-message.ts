import { Schema } from "effect";

export const ActionMessage = Schema.Struct({
  type: Schema.Literal("action"),
  action: Schema.String,
  payload: Schema.Unknown,
});
export type ActionMessage = typeof ActionMessage.Type;

export const MutationMessage = Schema.Struct({
  type: Schema.Literal("mutation"),
  transactionId: Schema.String,
  mutations: Schema.Array(Schema.Unknown),
});
export type MutationMessage = typeof MutationMessage.Type;

export const AiChatRequest = Schema.Struct({
  type: Schema.Literal("ai-chat"),
  content: Schema.String,
});
export type AiChatRequest = typeof AiChatRequest.Type;

export const ClientMessage = Schema.Union([ActionMessage, MutationMessage, AiChatRequest]);
export type ClientMessage = typeof ClientMessage.Type;
