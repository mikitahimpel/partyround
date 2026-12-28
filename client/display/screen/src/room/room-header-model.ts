import { Data } from "effect";
import { ConnectionState } from "@partyround/client-session";
import type { GameModeId } from "@partyround/schema";

import { type GameStage, type RoomCard, RoomStage } from "../tv-screen.ts";

/** Coral for the screen itself, green a live room, amber and red a connection in trouble. */
export type DotTone = "game" | "live" | "warning" | "danger";

/** One end of the room's header row. */
export type HeaderSide = Data.TaggedEnum<{
  Brand: {};
  Label: { readonly label: string; readonly dot: DotTone };
  /** A label led by the game's own token. */
  Game: { readonly label: string; readonly mode: GameModeId };
  Join: { readonly code: string };
  Note: { readonly text: string };
}>;
export const HeaderSide = Data.taggedEnum<HeaderSide>();

export interface RoomHeaderModel {
  readonly left: HeaderSide;
  readonly right: HeaderSide;
}

type EyebrowOf = (game: GameStage) => string;

const troubleOf = (connection: ConnectionState): HeaderSide | null =>
  ConnectionState.$match(connection, {
    Idle: () => null,
    Connecting: () => null,
    Open: () => null,
    Reconnecting: () => HeaderSide.Label({ label: "Reconnecting…", dot: "warning" }),
    Closed: () => HeaderSide.Label({ label: "Offline", dot: "danger" }),
  });

const gameLabel = (room: RoomCard, detail: string) =>
  HeaderSide.Game({ label: `${room.gameTitle} · ${detail}`, mode: room.mode });

const leftOf = (room: RoomCard, stage: RoomStage, eyebrowOf: EyebrowOf): HeaderSide =>
  RoomStage.$match(stage, {
    Waiting: () => HeaderSide.Brand(),
    SwitchingGame: () => HeaderSide.Brand(),
    Lobby: () => HeaderSide.Brand(),
    Starting: () => gameLabel(room, "Get ready"),
    Playing: ({ game }) => gameLabel(room, eyebrowOf(game)),
    Finished: () => gameLabel(room, "Final standings"),
  });

// The join code stays in reach on every game screen, so late arrivals can still get in.
const rightOf = (room: RoomCard, stage: RoomStage): HeaderSide =>
  RoomStage.$match(stage, {
    Waiting: () => gameLabel(room, room.name),
    SwitchingGame: () => HeaderSide.Note({ text: room.name }),
    Lobby: () => gameLabel(room, room.name),
    Starting: () => HeaderSide.Join({ code: room.code }),
    Playing: () => HeaderSide.Join({ code: room.code }),
    Finished: () => HeaderSide.Note({ text: room.name }),
  });

/** The header row of every room screen; a connection in trouble takes the right-hand end. */
export const roomHeaderOf = (
  room: RoomCard,
  connection: ConnectionState,
  stage: RoomStage,
  eyebrowOf: EyebrowOf,
): RoomHeaderModel => ({
  left: leftOf(room, stage, eyebrowOf),
  right: troubleOf(connection) ?? rightOf(room, stage),
});
