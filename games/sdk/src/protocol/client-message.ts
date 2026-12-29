import { Schema } from "effect";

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

export type ClientMessage<Action> =
  | { readonly _tag: "Room"; readonly command: RoomCommand }
  | { readonly _tag: "Game"; readonly action: Action };
