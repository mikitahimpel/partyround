import { Data } from "effect";
import { ConnectionState } from "@partyround/client-session";
import type { GameModeId, Localized, UiLocale } from "@partyround/schema";

import { type GameStage, type RoomCard, RoomStage } from "../tv-screen.ts";

/** Coral for the screen itself, green a live room, amber and red a connection in trouble. */
export type DotTone = "game" | "live" | "warning" | "danger";

/** One end of the room's header row. */
export type HeaderSide = Data.TaggedEnum<{
  Brand: {};
  Label: { readonly label: string; readonly dot: DotTone };
  /** A label led by the game's own token. */
  Game: { readonly label: string; readonly mode: GameModeId };
  Join: { readonly label: string; readonly code: string };
  Note: { readonly text: string };
}>;
export const HeaderSide = Data.taggedEnum<HeaderSide>();

export interface RoomHeaderModel {
  readonly left: HeaderSide;
  readonly right: HeaderSide;
}

type EyebrowOf = (game: GameStage, locale: UiLocale) => string;

const copy = {
  reconnecting: { en: "Reconnecting…", ru: "Переподключаемся…" },
  offline: { en: "Offline", ru: "Нет связи" },
  getReady: { en: "Get ready", ru: "Приготовьтесь" },
  finalStandings: { en: "Final standings", ru: "Итоги" },
  joinWith: { en: "Join with", ru: "Вход по коду" },
} satisfies Record<string, Localized>;

const troubleOf = (connection: ConnectionState, locale: UiLocale): HeaderSide | null =>
  ConnectionState.$match(connection, {
    Idle: () => null,
    Connecting: () => null,
    Open: () => null,
    Reconnecting: () => HeaderSide.Label({ label: copy.reconnecting[locale], dot: "warning" }),
    Closed: () => HeaderSide.Label({ label: copy.offline[locale], dot: "danger" }),
  });

const gameLabel = (room: RoomCard, detail: string, locale: UiLocale) =>
  HeaderSide.Game({ label: `${room.gameTitle[locale]} · ${detail}`, mode: room.mode });

const leftOf = (
  room: RoomCard,
  stage: RoomStage,
  eyebrowOf: EyebrowOf,
  locale: UiLocale,
): HeaderSide =>
  RoomStage.$match(stage, {
    Waiting: () => HeaderSide.Brand(),
    SwitchingGame: () => HeaderSide.Brand(),
    Lobby: () => HeaderSide.Brand(),
    Starting: () => gameLabel(room, copy.getReady[locale], locale),
    Playing: ({ game }) => gameLabel(room, eyebrowOf(game, locale), locale),
    Finished: ({ game, reviewing }) =>
      gameLabel(
        room,
        reviewing === true ? eyebrowOf(game, locale) : copy.finalStandings[locale],
        locale,
      ),
  });

const joinOf = (room: RoomCard, locale: UiLocale) =>
  HeaderSide.Join({ label: copy.joinWith[locale], code: room.code });

// The join code stays in reach on every game screen, so late arrivals can still get in.
const rightOf = (room: RoomCard, stage: RoomStage, locale: UiLocale): HeaderSide =>
  RoomStage.$match(stage, {
    Waiting: () => gameLabel(room, room.name, locale),
    SwitchingGame: () => HeaderSide.Note({ text: room.name }),
    Lobby: () => gameLabel(room, room.name, locale),
    Starting: () => joinOf(room, locale),
    Playing: () => joinOf(room, locale),
    Finished: () => HeaderSide.Note({ text: room.name }),
  });

/** The header row of every room screen; a connection in trouble takes the right-hand end. */
export const roomHeaderOf = (
  room: RoomCard,
  connection: ConnectionState,
  stage: RoomStage,
  eyebrowOf: EyebrowOf,
  locale: UiLocale,
): RoomHeaderModel => ({
  left: leftOf(room, stage, eyebrowOf, locale),
  right: troubleOf(connection, locale) ?? rightOf(room, stage, locale),
});
