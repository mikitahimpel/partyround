import { type Localized, pluralOf, type UiLocale } from "@partyround/schema";

/** Every line the TV app prints itself; games and status screens bring their own. */
export interface TvCopy {
  /**
   * Pairing speaks to the host: guests read a big code as the room's and try to join with it,
   * so the QR leads and the screen's code stays small, marked as the host's.
   */
  readonly pairing: {
    readonly eyebrow: string;
    readonly headline: string;
    readonly scanDetail: (host: string) => string;
    readonly codeTitle: string;
    readonly codeNote: string;
    readonly manual: (host: string) => string;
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
  };
  readonly startsIn: (game: string) => string;
  /** A TV linked to an account, choosing which of its host's rooms to show. */
  readonly linked: {
    readonly eyebrow: (name: string) => string;
    readonly title: string;
    readonly detail: string;
    readonly empty: (host: string) => string;
    /** Where a room stands, on its card. */
    readonly status: {
      readonly playing: string;
      readonly lobby: string;
      readonly notStarted: string;
      readonly ended: string;
    };
  };
  /** The settings page that links the TV to an account. */
  readonly signIn: {
    readonly title: string;
    readonly open: string;
    readonly enterCode: string;
    readonly scan: string;
    readonly expiresIn: (clock: string) => string;
    readonly done: (name: string) => string;
    readonly failed: string;
  };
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
    /** The one button of an alert that only informs. */
    readonly ok: string;
    readonly about: string;
    readonly version: string;
    readonly website: string;
    readonly websiteFooter: string;
    readonly account: string;
    readonly signIn: string;
    readonly signInFooter: string;
    readonly signedInAs: (name: string) => string;
    readonly signedInFooter: string;
    readonly signOut: string;
    readonly signOutConfirmTitle: string;
    readonly signOutConfirmMessage: string;
  };
}

/** A language's name in that language, as the system's language lists show it. */
export const languageNames: Localized = { en: "English", ru: "Русский" };

const en: TvCopy = {
  pairing: {
    eyebrow: "For the host",
    headline: "Host: point your phone's camera here",
    scanDetail: (host) =>
      `Your phone opens ${host} with your rooms. Tap Show here on the one for this TV.`,
    codeTitle: "Screen code",
    codeNote: "For the host only, not for joining the game.",
    manual: (host) => `No camera? On ${host}, open your room, choose TV and enter this code.`,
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
  },
  startsIn: (game) => `${game} starts in`,
  linked: {
    eyebrow: (name) => `Signed in as ${name}`,
    title: "My rooms",
    detail: "Choose one to show, or open it on your phone. In a room, Menu brings you back here.",
    empty: (host) => `You have no rooms yet. Create one on ${host} and it shows up here.`,
    status: {
      playing: "Playing",
      lobby: "Lobby",
      notStarted: "Not started",
      ended: "Ended",
    },
  },
  signIn: {
    title: "Sign In",
    open: "On your phone, open",
    enterCode: "and enter this code",
    scan: "Or scan this with your phone's camera.",
    expiresIn: (clock) => `Code expires in ${clock}`,
    done: (name) => `Signed in as ${name}`,
    failed: "Couldn't get a code. Check the TV's network and try again.",
  },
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
    ok: "OK",
    about: "About",
    version: "Version",
    website: "Website",
    websiteFooter: "Scan with your phone to host a room.",
    account: "Account",
    signIn: "Sign In",
    signInFooter: "See your rooms on this TV, and have it follow the room you open on your phone.",
    signedInAs: (name) => `Signed in as ${name}`,
    signedInFooter: "This TV shows the room you open on your phone.",
    signOut: "Sign Out",
    signOutConfirmTitle: "Sign out of PartyRound?",
    signOutConfirmMessage: "This TV forgets your account and shows a new pairing code.",
  },
};

const ru: TvCopy = {
  pairing: {
    eyebrow: "Для ведущего",
    headline: "Ведущий: наведи камеру телефона",
    scanDetail: (host) =>
      `Откроется ${host} со списком твоих комнат. Нажми «Показать здесь» у нужной.`,
    codeTitle: "Код экрана",
    codeNote: "Только для ведущего, не для входа в игру.",
    manual: (host) => `Без камеры: на ${host} открой комнату, выбери «ТВ» и введи код.`,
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
  },
  startsIn: (game) => `${game}: старт через`,
  linked: {
    eyebrow: (name) => `Вход: ${name}`,
    title: "Мои комнаты",
    detail: "Выбери комнату или открой её на телефоне. В комнате кнопка «Меню» вернёт сюда.",
    empty: (host) => `Комнат пока нет. Создай комнату на ${host}, и она появится здесь.`,
    status: {
      playing: "Идёт игра",
      lobby: "Лобби",
      notStarted: "Не начиналась",
      ended: "Закончилась",
    },
  },
  signIn: {
    title: "Вход",
    open: "На телефоне открой",
    enterCode: "и введи этот код",
    scan: "Или отсканируй камерой телефона.",
    expiresIn: (clock) => `Код действует ещё ${clock}`,
    done: (name) => `Вход выполнен: ${name}`,
    failed: "Не получилось получить код. Проверь сеть телевизора и попробуй ещё раз.",
  },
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
    ok: "Понятно",
    about: "О приложении",
    version: "Версия",
    website: "Сайт",
    websiteFooter: "Отсканируй телефоном, чтобы создать комнату.",
    account: "Аккаунт",
    signIn: "Войти",
    signInFooter:
      "Твои комнаты на этом телевизоре, и он сам переключается на комнату, открытую на телефоне.",
    signedInAs: (name) => `Вход выполнен: ${name}`,
    signedInFooter: "Телевизор показывает комнату, которую ты открываешь на телефоне.",
    signOut: "Выйти",
    signOutConfirmTitle: "Выйти из PartyRound?",
    signOutConfirmMessage: "Телевизор забудет твой аккаунт и покажет новый код подключения.",
  },
};

const copies: Localized<TvCopy> = { en, ru };

export const tvCopyOf = (locale: UiLocale): TvCopy => copies[locale];
