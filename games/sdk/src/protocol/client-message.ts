import { Data, Schema } from "effect";

export const RoomCommand = Schema.TaggedUnion({
  Ready: {},
  Unready: {},
  Start: {},
  End: {},
  Resume: {},
});
export type RoomCommand = typeof RoomCommand.Type;

const REQUEST_ID_MAX_LENGTH = 64;

/**
 * Names one message so its answer can be told apart: the room replies to the sender alone with
 * `Accepted` or `Rejected` carrying the same id. A client that sends none gets no `Accepted`.
 */
export const RequestId = Schema.String.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(REQUEST_ID_MAX_LENGTH),
);
export type RequestId = typeof RequestId.Type;

export const makeClientMessageSchema = <S extends Schema.Top>(action: S) =>
  Schema.TaggedUnion({
    Room: { command: RoomCommand, requestId: Schema.optional(RequestId) },
    Game: { action, requestId: Schema.optional(RequestId) },
  });

export type ClientMessage<Action> = Data.TaggedEnum<{
  Room: { readonly command: RoomCommand; readonly requestId?: RequestId };
  Game: { readonly action: Action; readonly requestId?: RequestId };
}>;

interface ClientMessageDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: ClientMessage<this["A"]>;
}

export const ClientMessage = Data.taggedEnum<ClientMessageDefinition>();
