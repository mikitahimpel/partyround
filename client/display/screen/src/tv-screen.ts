import type { Evening } from "./room/evening.ts";
import { Data } from "effect";
import type { ConnectionState } from "@partyround/client-session";
import type { Seat } from "@partyround/game-sdk";
import type { BigScreen, TaggedView } from "@partyround/game-sdk/screen";
import type { LinkedOwner, OwnedRoom } from "@partyround/protocol-display";
import type { GameModeId, Localized, UiLocale } from "@partyround/schema";

type Seats = ReadonlyArray<Seat>;

export type ReadStage<R> = <View extends TaggedView>(bigScreen: BigScreen<View>, view: View) => R;

/**
 * A game's public view packed with the big screen that draws it, so a screen shows any game
 * without a case per game. `moment` is the view's tag.
 */
export interface GameStage {
  readonly mode: GameModeId;
  readonly moment: string;
  readonly show: <R>(read: ReadStage<R>) => R;
}

export const gameStageOf = <View extends TaggedView>(
  mode: GameModeId,
  bigScreen: BigScreen<View>,
  view: View,
): GameStage => ({ mode, moment: view._tag, show: (read) => read(bigScreen, view) });

/** Where the room is, as the TV last heard it. */
export type RoomStage = Data.TaggedEnum<{
  Waiting: {};
  /** The host moved the room on to its next game; the display reloads it. */
  SwitchingGame: {};
  /** Between games the lobby also shows the evening so far, once a game has finished. */
  Lobby: { readonly seats: Seats; readonly evening?: Evening };
  Starting: { readonly seats: Seats; readonly startsAt: number };
  Playing: { readonly seats: Seats; readonly game: GameStage; readonly timerEndsAt: number | null };
  Finished: { readonly seats: Seats; readonly game: GameStage };
}>;
export const RoomStage = Data.taggedEnum<RoomStage>();

export interface RoomCard {
  readonly name: string;
  readonly code: string;
  readonly joinUrl: string;
  /** The game's name in every language; the screen picks one as it draws. */
  readonly gameTitle: Localized;
  /** The game the room plays, for its colours and token. */
  readonly mode: GameModeId;
  /** How many players the room takes: the host too, unless they only present. */
  readonly seatLimit: number;
  /** The host leads the game from their phone and takes no player's seat (Board). */
  readonly hostPresents: boolean;
  /** The language the room is played in, when it says: its pack's, or else its host's. */
  readonly language?: UiLocale;
}

/** Everything the TV can show, from asking for a pairing code to the podium. */
export type TvScreen = Data.TaggedEnum<{
  Starting: {};
  Pairing: { readonly code: string; readonly pairUrl: string; readonly expiresAt: number };
  /** Linked to a host's account with none of their rooms open: the TV offers them. */
  Linked: { readonly owner: LinkedOwner; readonly rooms: ReadonlyArray<OwnedRoom> };
  CodeExpired: {};
  Revoked: {};
  LoadingRoom: {};
  RoomMissing: {};
  InRoom: {
    readonly room: RoomCard;
    readonly connection: ConnectionState;
    readonly stage: RoomStage;
  };
}>;
export const TvScreen = Data.taggedEnum<TvScreen>();
