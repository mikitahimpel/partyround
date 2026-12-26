import { Schema } from "effect";
import { type DisplayView, makeDisplayViewSchema } from "./display-view";

// WebSocket close code (4000–4999 is the application range) sent after `Revoked`.
export const DISPLAY_REVOKED_CLOSE_CODE = 4001;

export const makeDisplayEventSchema = <S extends Schema.Top>(game: S) =>
  Schema.TaggedUnion({
    Snapshot: { view: makeDisplayViewSchema(game) },
    Revoked: {},
  });

export type DisplayEvent<View> =
  | { readonly _tag: "Snapshot"; readonly view: DisplayView<View> }
  | { readonly _tag: "Revoked" };

export const displaySnapshot = <View>(view: DisplayView<View>): DisplayEvent<View> => ({
  _tag: "Snapshot",
  view,
});

export const displayRevoked: DisplayEvent<never> = { _tag: "Revoked" };
