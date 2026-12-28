import { type Localized, pluralOf, type UiLocale } from "@partyround/schema";

/** Every line the TV app prints itself; games and status screens bring their own. */
export interface TvCopy {
  readonly pairing: {
    readonly eyebrow: string;
    readonly headline: string;
    /** Followed by the web address on a line of its own. */
    readonly openOnPhone: string;
    readonly chooseTv: string;
    readonly enterCode: string;
    readonly scanTitle: string;
    readonly scanDetail: (host: string) => string;
    readonly expiresIn: (clock: string) => string;
  };
  readonly lobby: {
    readonly eyebrow: string;
    readonly headline: string;
    readonly codeAt: (host: string) => string;
    readonly seatsTaken: string;
    readonly openSeat: string;
    readonly more: (count: number) => string;
    readonly hostStarts: string;
    readonly joinWith: string;
  };
  readonly startsIn: (game: string) => string;
  readonly settings: {
    readonly button: string;
    readonly title: string;
    readonly language: string;
    readonly systemLanguage: (current: string) => string;
    readonly languageFooter: string;
    readonly pairing: string;
    readonly pairAgain: string;
    readonly pairAgainFooter: (room: string) => string;
    readonly pairAgainConfirmTitle: string;
    readonly pairAgainConfirmMessage: string;
    readonly pairAgainConfirm: string;
    readonly cancel: string;
    readonly about: string;
    readonly version: string;
    readonly website: string;
    readonly websiteFooter: string;
  };
}

/** A language's name in that language, as the system's language lists show it. */
export const languageNames: Localized = { en: "English", ru: "Русский" };

const en: TvCopy = {
  pairing: {
    eyebrow: "Ready to pair",
    headline: "Pair this TV with your room",
    openOnPhone: "On your phone, open",
    chooseTv: "Open your room and choose TV",
    enterCode: "Enter this code",
    scanTitle: "Or scan with your phone",
    scanDetail: (host) =>
      `Your phone opens ${host} with your rooms. Tap Show here on the one for this TV.`,
    expiresIn: (clock) => `Code expires in ${clock}`,
  },
  lobby: {
    eyebrow: "Lobby live",
    headline: "Grab your phone\nand join the room.",
    codeAt: (host) => `${host} · code`,
    seatsTaken: "SEATS TAKEN",
    openSeat: "Open seat",
    more: (count) => `+${count} more`,
    hostStarts: "The host starts when everyone is in",
    joinWith: "Join with",
  },
  startsIn: (game) => `${game} starts in`,
  settings: {
    button: "Settings",
    title: "Settings",
    language: "Language",
    systemLanguage: (current) => `System (${current})`,
    languageFooter: "System follows the language of this Apple TV.",
    pairing: "Room",
    pairAgain: "Pair with Another Room",
    pairAgainFooter: (room) => `This TV leaves ${room} and shows a new pairing code.`,
    pairAgainConfirmTitle: "Pair with another room?",
    pairAgainConfirmMessage: "This TV leaves the room it shows and gets a new pairing code.",
    pairAgainConfirm: "Pair Again",
    cancel: "Cancel",
    about: "About",
    version: "Version",
    website: "Website",
    websiteFooter: "Scan with your phone to host a room.",
  },
};

const ru: TvCopy = {
  pairing: {
    eyebrow: "Готов к подключению",
    headline: "Подключи телевизор к\u00a0комнате",
    openOnPhone: "На телефоне открой",
    chooseTv: "Открой комнату и выбери «ТВ»",
    enterCode: "Введи этот код",
    scanTitle: "Или отсканируй телефоном",
    scanDetail: (host) =>
      `Откроется ${host} со списком твоих комнат. Нажми «Показать здесь» у нужной.`,
    expiresIn: (clock) => `Код действует ещё ${clock}`,
  },
  lobby: {
    eyebrow: "Лобби открыто",
    headline: "Бери телефон\nи заходи в комнату.",
    codeAt: (host) => `${host} · код`,
    seatsTaken: "МЕСТА ЗАНЯТЫ",
    openSeat: "Свободно",
    more: (count) =>
      `ещё ${count} ${pluralOf("ru", count, {
        one: "игрок",
        few: "игрока",
        many: "игроков",
        other: "игрока",
      })}`,
    hostStarts: "Ведущий начнёт, когда все соберутся",
    joinWith: "Вход по коду",
  },
  startsIn: (game) => `${game}: старт через`,
  settings: {
    button: "Настройки",
    title: "Настройки",
    language: "Язык",
    systemLanguage: (current) => `Системный (${current})`,
    languageFooter: "Системный язык повторяет язык этого Apple TV.",
    pairing: "Комната",
    pairAgain: "Подключить другую комнату",
    pairAgainFooter: (room) => `Телевизор покинет «${room}» и покажет новый код подключения.`,
    pairAgainConfirmTitle: "Подключить другую комнату?",
    pairAgainConfirmMessage: "Телевизор покинет текущую комнату и получит новый код подключения.",
    pairAgainConfirm: "Подключить заново",
    cancel: "Отменить",
    about: "О приложении",
    version: "Версия",
    website: "Сайт",
    websiteFooter: "Отсканируй телефоном, чтобы создать комнату.",
  },
};

const copies: Localized<TvCopy> = { en, ru };

export const tvCopyOf = (locale: UiLocale): TvCopy => copies[locale];
