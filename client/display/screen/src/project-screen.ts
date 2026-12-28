import { Match } from "effect";
import {
  PairingState,
  type DisplayCredentials,
  type DisplaySessionState,
  type DisplayScreen as SessionScreen,
} from "@partyround/client-session";
import type { RoomState } from "@partyround/game-sdk";
import type { Localized, Room } from "@partyround/schema";

import type { DisplayLinks } from "./links.ts";
import { type GameStage, type RoomCard, RoomStage, TvScreen } from "./tv-screen.ts";

export type ToGameStage<View> = (view: View) => GameStage;

export interface PairingScreens {
  readonly pairUrlOf: (code: string) => string;
  readonly paired: (display: DisplayCredentials, roomCode: string) => TvScreen;
}

export const screenOfPairing = (pairing: PairingState, screens: PairingScreens): TvScreen =>
  PairingState.$match(pairing, {
    Registering: () => TvScreen.Starting(),
    Checking: () => TvScreen.Starting(),
    Unpaired: ({ code, expiresAt }) =>
      TvScreen.Pairing({ code, expiresAt, pairUrl: screens.pairUrlOf(code) }),
    Paired: ({ display, roomCode }) => screens.paired(display, roomCode),
    Linked: ({ owner, rooms }) => TvScreen.Linked({ owner, rooms }),
    Expired: () => TvScreen.CodeExpired(),
    Revoked: () => TvScreen.Revoked(),
  });

export const roomCardOf = (links: DisplayLinks, room: Room, gameTitle: Localized): RoomCard => ({
  name: room.name,
  code: room.code,
  joinUrl: links.joinUrlOf(room.code),
  gameTitle,
  mode: room.mode,
  seatLimit: room.maxPlayers,
});

export const stageOfRoom = <View>(
  room: RoomState<View>,
  timerEndsAt: number | null,
  toGame: ToGameStage<View>,
): RoomStage =>
  Match.valueTags(room, {
    Lobby: ({ seats }) => RoomStage.Lobby({ seats }),
    Starting: ({ seats, startsAt }) => RoomStage.Starting({ seats, startsAt }),
    Playing: ({ seats, game }) => RoomStage.Playing({ seats, game: toGame(game), timerEndsAt }),
    Finished: ({ seats, game }) => RoomStage.Finished({ seats, game: toGame(game) }),
  });

const stageOfSession = <View>(screen: SessionScreen<View>, toGame: ToGameStage<View>) => {
  if (screen._tag === "Showing") {
    return stageOfRoom(screen.view.room, screen.view.timerEndsAt, toGame);
  }
  if (screen._tag === "Switched") {
    return RoomStage.SwitchingGame();
  }
  return RoomStage.Waiting();
};

/** A revoke ends the room on screen at once; anything else keeps the last view it had. */
export const screenOfSession = <View>(
  room: RoomCard,
  session: DisplaySessionState<View>,
  toGame: ToGameStage<View>,
): TvScreen => {
  if (session.screen._tag === "Revoked") {
    return TvScreen.Revoked();
  }
  const stage = stageOfSession(session.screen, toGame);
  return TvScreen.InRoom({ room, connection: session.connection, stage });
};
