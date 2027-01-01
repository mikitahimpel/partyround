import { Match } from "effect";
import {
  PairingState,
  type DisplayCredentials,
  type DisplaySessionState,
} from "@partyround/client-session";
import type { RoomState } from "@partyround/game-sdk";
import { gameFor } from "@partyround/games";
import type { Localized, Room } from "@partyround/schema";

import type { DisplayLinks } from "./links.ts";
import { eveningOf, type Evening } from "./room/evening.ts";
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

// A host who only presents sits in the room but not in a player's seat.
const HOST_SEAT = 1;

const seatsOf = (room: Room) => {
  const hostPresents = gameFor(room.mode).host === "presents";
  const seatLimit = hostPresents ? room.maxPlayers - HOST_SEAT : room.maxPlayers;
  return { seatLimit, hostPresents };
};

// The host's language, set for the room; a pack in another language changes only its content.
const languageOf = (room: Room) => {
  const language = room.settings.language;
  return language === undefined ? {} : { language };
};

export const roomCardOf = (links: DisplayLinks, room: Room, gameTitle: Localized): RoomCard => ({
  name: room.name,
  code: room.code,
  joinUrl: links.joinUrlOf(room.code),
  gameTitle,
  mode: room.mode,
  ...seatsOf(room),
  ...languageOf(room),
});

export const stageOfRoom = <View>(
  room: RoomState<View>,
  timerEndsAt: number | null,
  toGame: ToGameStage<View>,
  evening?: Evening,
): RoomStage =>
  Match.valueTags(room, {
    Lobby: ({ seats }) => RoomStage.Lobby(evening === undefined ? { seats } : { seats, evening }),
    Starting: ({ seats, startsAt }) => RoomStage.Starting({ seats, startsAt }),
    Playing: ({ seats, game }) => RoomStage.Playing({ seats, game: toGame(game), timerEndsAt }),
    Finished: ({ seats, game }) => RoomStage.Finished({ seats, game: toGame(game) }),
  });

const stageOfSession = <View>(session: DisplaySessionState<View>, toGame: ToGameStage<View>) => {
  const screen = session.screen;
  if (screen._tag === "Showing") {
    const evening = eveningOf(session.lobby);
    return stageOfRoom(screen.view.room, screen.view.timerEndsAt, toGame, evening);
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
  const stage = stageOfSession(session, toGame);
  return TvScreen.InRoom({ room, connection: session.connection, stage });
};
