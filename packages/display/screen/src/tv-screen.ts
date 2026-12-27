import { Data } from "effect";
import type { ConnectionState } from "@partyround/client-session";
import type { Seat } from "@partyround/game-core";
import type { QuizView } from "@partyround/game-quiz";
import type { SignalView } from "@partyround/game-signal";
import type { WhoAmIView } from "@partyround/game-who-am-i";

type Seats = ReadonlyArray<Seat>;

/** A game's public view, tagged with the game that draws it. */
export type GameStage = Data.TaggedEnum<{
  WhoAmI: { readonly view: WhoAmIView };
  Quiz: { readonly view: QuizView };
  Signal: { readonly view: SignalView };
}>;
export const GameStage = Data.taggedEnum<GameStage>();

/** Where the room is, as the TV last heard it. */
export type RoomStage = Data.TaggedEnum<{
  Waiting: {};
  /** The host moved the room on to its next game; the display reloads it. */
  SwitchingGame: {};
  Lobby: { readonly seats: Seats };
  Starting: { readonly seats: Seats; readonly startsAt: number };
  Playing: { readonly seats: Seats; readonly game: GameStage; readonly timerEndsAt: number | null };
  Finished: { readonly seats: Seats; readonly game: GameStage };
}>;
export const RoomStage = Data.taggedEnum<RoomStage>();

export interface RoomCard {
  readonly name: string;
  readonly code: string;
  readonly joinUrl: string;
  readonly gameTitle: string;
  /** How many players the room takes, host included. */
  readonly seatLimit: number;
}

/** Everything the TV can show, from asking for a pairing code to the podium. */
export type TvScreen = Data.TaggedEnum<{
  Starting: {};
  Pairing: { readonly code: string; readonly pairUrl: string; readonly expiresAt: number };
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
