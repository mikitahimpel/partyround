import { Schema } from "effect";
import { RoomLobbyView } from "../room/room-meta";
import { type DisplayView, makeDisplayViewSchema } from "./display-view";

// WebSocket close code (4000–4999 is the application range) sent after `Revoked`.
export const DISPLAY_REVOKED_CLOSE_CODE = 4001;

export const makeDisplayEventSchema = <S extends Schema.Top>(game: S) =>
  Schema.TaggedUnion({
    Snapshot: { view: makeDisplayViewSchema(game) },
    Revoked: {},
    Switched: { mode: Schema.String },
    // The room beside its games, only at protocol 2.
    Room: { room: RoomLobbyView },
  });

export type DisplayEvent<View> =
  | { readonly _tag: "Snapshot"; readonly view: DisplayView<View> }
  | { readonly _tag: "Revoked" }
  | { readonly _tag: "Switched"; readonly mode: string }
  | { readonly _tag: "Room"; readonly room: RoomLobbyView };

export const displaySnapshot = <View>(view: DisplayView<View>): DisplayEvent<View> => ({
  _tag: "Snapshot",
  view,
});

export const displayRevoked: DisplayEvent<never> = { _tag: "Revoked" };

export const displaySwitched = (mode: string): DisplayEvent<never> => ({ _tag: "Switched", mode });
