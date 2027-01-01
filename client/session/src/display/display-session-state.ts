import { Data, type Option } from "effect";
import type {
  AnyGameDefinition,
  DisplayEvent,
  DisplayView,
  RoomLobbyView,
} from "@partyround/game-sdk";
import type { ConnectionState } from "../connection/connection-state";
import type { LinkInput } from "../socket/link-input";

export type DisplayScreen<View> = Data.TaggedEnum<{
  Waiting: {};
  Showing: { readonly view: DisplayView<View> };
  Revoked: {};
  // The room moved on to another game; the display reloads the room and reconnects.
  Switched: { readonly mode: string };
}>;

export interface DisplayScreenDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: DisplayScreen<this["A"]>;
}

export const DisplayScreen = Data.taggedEnum<DisplayScreenDefinition>();

export type DisplaySessionInput<View> = LinkInput<DisplayEvent<View>>;

export interface DisplaySessionState<View> {
  readonly connection: ConnectionState;
  readonly screen: DisplayScreen<View>;
  // The room beside its games (who is in, the evening's scores), once it first told the display.
  readonly lobby: Option.Option<RoomLobbyView>;
}

export type GameDisplayView<G extends AnyGameDefinition> = G["schemas"]["displayView"]["Type"];
