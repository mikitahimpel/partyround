import type { ConnectionState } from "@partyround/client-session";
import type { PropName } from "@partyround/display-model";
import type { Localized, UiLocale } from "@partyround/schema";

export type StatusTone = "game" | "warning" | "danger";

/** A moment between rooms, composed around a prop: what is happening and what comes next. */
export interface StatusLook {
  readonly prop: PropName;
  readonly eyebrow: string;
  readonly title: string;
  readonly detail: string;
  readonly tone?: StatusTone;
  readonly busy?: boolean;
  readonly faded?: boolean;
}

/** What the screen calls itself in copy, and how it gets back online. */
export interface DisplaySurface {
  /** "TV" on the Apple TV, "screen" in a browser; after "this" (Russian: after "этот"). */
  readonly noun: Localized;
  /** The last line of the offline screen. */
  readonly offlineAdvice: Localized;
}

export const appleTvSurface: DisplaySurface = {
  noun: { en: "TV", ru: "телевизор" },
  offlineAdvice: {
    en: "Check the TV's network, then reopen PartyRound.",
    ru: "Проверь сеть телевизора и снова открой PartyRound.",
  },
};

export const browserSurface: DisplaySurface = {
  noun: { en: "screen", ru: "экран" },
  offlineAdvice: {
    en: "Check this computer's network, then reload the page.",
    ru: "Проверь сеть этого компьютера и обнови страницу.",
  },
};

export interface StatusLooks {
  readonly starting: StatusLook;
  readonly codeExpired: StatusLook;
  readonly revoked: StatusLook;
  readonly loadingRoom: StatusLook;
  readonly roomMissing: StatusLook;
  readonly joining: StatusLook;
  readonly offline: StatusLook;
  readonly switchingGame: StatusLook;
}

type LookCopy = Pick<StatusLook, "eyebrow" | "title" | "detail">;
type LooksCopy = Readonly<Record<keyof StatusLooks, LookCopy>>;

const englishCopy = (noun: string, offlineAdvice: string): LooksCopy => ({
  starting: {
    eyebrow: "PartyRound",
    title: `Setting up this ${noun}`,
    detail: "Getting a pairing code…",
  },
  codeExpired: { eyebrow: "Pairing", title: "That code expired", detail: "Getting a fresh one…" },
  revoked: {
    eyebrow: "Disconnected",
    title: `This ${noun} was disconnected`,
    detail: "The host removed it from the room. A new pairing code is on its way.",
  },
  loadingRoom: { eyebrow: "Paired", title: "Opening the room", detail: "Bringing up the lobby…" },
  roomMissing: {
    eyebrow: "Room closed",
    title: "That room is gone",
    detail: `Ask the host to pair this ${noun} with a room that is still open.`,
  },
  joining: {
    eyebrow: "Connecting",
    title: "Joining the room",
    detail: "The room appears as soon as it answers…",
  },
  offline: { eyebrow: "Offline", title: "Lost the room", detail: offlineAdvice },
  switchingGame: {
    eyebrow: "Game night",
    title: "Next game coming up",
    detail: "The host moved the table on. It appears here in a moment…",
  },
});

// Both nouns ("телевизор", "экран") are masculine and inanimate, so one set of endings fits.
const russianCopy = (noun: string, offlineAdvice: string): LooksCopy => ({
  starting: {
    eyebrow: "PartyRound",
    title: `Настраиваем этот ${noun}`,
    detail: "Получаем код для подключения…",
  },
  codeExpired: {
    eyebrow: "Подключение",
    title: "Срок кода истёк",
    detail: "Получаем новый…",
  },
  revoked: {
    eyebrow: "Отключено",
    title: `Этот ${noun} отключён`,
    detail: "Ведущий убрал его из комнаты. Новый код подключения уже в пути.",
  },
  loadingRoom: {
    eyebrow: "Подключено",
    title: "Открываем комнату",
    detail: "Готовим лобби…",
  },
  roomMissing: {
    eyebrow: "Комната закрыта",
    title: "Этой комнаты больше нет",
    detail: `Попроси ведущего подключить этот ${noun} к открытой комнате.`,
  },
  joining: {
    eyebrow: "Соединяемся",
    title: "Заходим в комнату",
    detail: "Комната появится, как только ответит…",
  },
  offline: { eyebrow: "Нет связи", title: "Связь с комнатой потеряна", detail: offlineAdvice },
  switchingGame: {
    eyebrow: "Игровой вечер",
    title: "Скоро следующая игра",
    detail: "Ведущий перешёл к следующей игре. Она появится здесь через мгновение…",
  },
});

const copyOf: Localized<(noun: string, offlineAdvice: string) => LooksCopy> = {
  en: englishCopy,
  ru: russianCopy,
};

export const statusLooksFor = (surface: DisplaySurface, locale: UiLocale): StatusLooks => {
  const copy = copyOf[locale](surface.noun[locale], surface.offlineAdvice[locale]);
  return {
    starting: { ...copy.starting, prop: "lobby-invite-stage", busy: true },
    codeExpired: {
      ...copy.codeExpired,
      prop: "invite-code-tile",
      tone: "warning",
      busy: true,
      faded: true,
    },
    revoked: { ...copy.revoked, prop: "host-pass-stage-cutout", tone: "danger", faded: true },
    loadingRoom: { ...copy.loadingRoom, prop: "game-room-hero", busy: true },
    roomMissing: { ...copy.roomMissing, prop: "game-room-hero", tone: "warning", faded: true },
    joining: { ...copy.joining, prop: "game-room-hero", busy: true },
    offline: { ...copy.offline, prop: "lobby-invite-stage", tone: "danger", faded: true },
    switchingGame: { ...copy.switchingGame, prop: "landing-how-run-round", busy: true },
  };
};

/** A room without a view yet is still joining, unless its socket gave up. */
export const waitingLookOf = (looks: StatusLooks, connection: ConnectionState): StatusLook =>
  connection._tag === "Closed" ? looks.offline : looks.joining;
