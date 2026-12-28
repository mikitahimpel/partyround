import { Data } from "effect";

export type CloseReason = Data.TaggedEnum<{
  Left: {};
  GaveUp: { readonly attempts: number };
  Revoked: {};
}>;
export const CloseReason = Data.taggedEnum<CloseReason>();

export type ConnectionState = Data.TaggedEnum<{
  Idle: {};
  Connecting: { readonly attempt: number };
  Open: {};
  Reconnecting: { readonly attempt: number };
  Closed: { readonly reason: CloseReason };
}>;
export const ConnectionState = Data.taggedEnum<ConnectionState>();

export type ConnectionEvent = Data.TaggedEnum<{
  Dial: {};
  Opened: {};
  Dropped: { readonly message: string };
  Close: { readonly reason: CloseReason };
}>;
export const ConnectionEvent = Data.taggedEnum<ConnectionEvent>();

export const isOpen = ConnectionState.$is("Open");
