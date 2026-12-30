import { Data, Schema } from "effect";

export const RoomCommand = Schema.TaggedUnion({
  Ready: {},
  Unready: {},
  Start: {},
  End: {},
  Resume: {},
});
export type RoomCommand = typeof RoomCommand.Type;

export const makeClientMessageSchema = <S extends Schema.Top>(action: S) =>
  Schema.TaggedUnion({
    Room: { command: RoomCommand },
    Game: { action },
  });

export type ClientMessage<Action> = Data.TaggedEnum<{
  Room: { readonly command: RoomCommand };
  Game: { readonly action: Action };
}>;

interface ClientMessageDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: ClientMessage<this["A"]>;
}

export const ClientMessage = Data.taggedEnum<ClientMessageDefinition>();
