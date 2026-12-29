import { Context, Data, Effect } from "effect";
import type { HostConfirm, HostStep, RejectionReason } from "@partyround/game-sdk";
import type { TvNotHostReason } from "@partyround/protocol-display";
import type { Localized } from "@partyround/schema";

/** What pressing a control does: send its step, ask first, or say what it waits for. */
export type HostPress = Data.TaggedEnum<{
  Send: { readonly step: HostStep };
  Confirm: { readonly confirm: HostConfirm; readonly step: HostStep };
  Explain: { readonly message: Localized };
}>;
export const HostPress = Data.taggedEnum<HostPress>();

/** Why a step did not go through, as a reason each screen says in its own language. */
export type HostStepFailure = Data.TaggedEnum<{
  /** The room turned the step down: the wrong moment, players not ready. */
  Refused: { readonly reason: RejectionReason };
  /** The screen may not steer this room. */
  NotHost: { readonly reason: TvNotHostReason };
  /** The step never got an answer: no network, a server error. */
  Unreachable: {};
}>;
export const HostStepFailure = Data.taggedEnum<HostStepFailure>();

/** The platform's system dialogs, each in the screen's language. */
export class HostDialogs extends Context.Service<
  HostDialogs,
  {
    /** Asks before a dangerous step; Cancel, Menu, Back and Escape all answer false. */
    readonly confirm: (confirm: HostConfirm) => Effect.Effect<boolean>;
    readonly tell: (title: Localized, message: Localized) => Effect.Effect<void>;
  }
>()("HostDialogs") {}

/** Takes a step to the room: a TV over its own endpoint, the host's phone over its socket. */
export class HostSender extends Context.Service<
  HostSender,
  { readonly send: (step: HostStep) => Effect.Effect<void, HostStepFailure> }
>()("HostSender") {}

const NOT_YET: Localized = { en: "Not yet", ru: "Пока нельзя" };
const DID_NOT_GO: Localized = { en: "That didn't work", ru: "Не получилось" };

const refusals: Readonly<Record<RejectionReason, Localized>> = {
  WrongPhase: {
    en: "The game has already moved on. Try again from what is on screen now.",
    ru: "Игра уже ушла дальше. Попробуйте снова с того, что сейчас на экране.",
  },
  NotHost: {
    en: "Only the host can do this.",
    ru: "Это может только ведущий.",
  },
  NotSeated: {
    en: "Open the room on your phone once to take the host's seat.",
    ru: "Откройте комнату на телефоне, чтобы занять место ведущего.",
  },
  NotYourTurn: { en: "It is not that player's turn.", ru: "Сейчас не ход этого игрока." },
  NotFound: { en: "That is no longer in the game.", ru: "Этого больше нет в игре." },
  AlreadyDone: { en: "That has already happened.", ru: "Это уже сделано." },
  NotEnoughPlayers: {
    en: "There are not enough players in the room.",
    ru: "В комнате не хватает игроков.",
  },
  PlayersNotReady: { en: "Not every player is ready yet.", ru: "Ещё не все игроки готовы." },
  Invalid: { en: "The game cannot take that step.", ru: "Игра не может сделать этот шаг." },
};

const notHost: Readonly<Record<TvNotHostReason, Localized>> = {
  UnknownDisplay: {
    en: "This screen is no longer known. Pair it again in Settings.",
    ru: "Этот экран больше не известен. Подключите его заново в настройках.",
  },
  NotLinked: {
    en: "Sign this screen in to the host's account to run the game from it.",
    ru: "Войдите на этом экране в аккаунт ведущего, чтобы вести с него игру.",
  },
  OtherRoom: {
    en: "This screen is showing another room now.",
    ru: "Этот экран сейчас показывает другую комнату.",
  },
  NotOwner: {
    en: "Only the room's host can run the game from a screen.",
    ru: "Вести игру с экрана может только ведущий этой комнаты.",
  },
};

const UNREACHABLE: Localized = {
  en: "The room did not answer. Check the connection and try again.",
  ru: "Комната не ответила. Проверьте подключение и попробуйте снова.",
};

/** What the screen says when a step did not go through. */
export const failureMessage = (failure: HostStepFailure): Localized =>
  HostStepFailure.$match(failure, {
    Refused: ({ reason }) => refusals[reason],
    NotHost: ({ reason }) => notHost[reason],
    Unreachable: () => UNREACHABLE,
  });

const sendAndReport = Effect.fn("sendAndReport")(function* (step: HostStep) {
  const sender = yield* HostSender;
  const dialogs = yield* HostDialogs;
  yield* sender
    .send(step)
    .pipe(Effect.catch((failure) => dialogs.tell(DID_NOT_GO, failureMessage(failure))));
});

/**
 * A press on a host control, the same on the phone, the web display and the Apple TV: a
 * waiting control explains itself, a dangerous one asks first, and a refusal is explained in
 * the screen's language.
 */
export const pressHost = Effect.fn("pressHost")(function* (press: HostPress) {
  const dialogs = yield* HostDialogs;
  if (press._tag === "Explain") return yield* dialogs.tell(NOT_YET, press.message);
  if (press._tag === "Confirm") {
    const goAhead = yield* dialogs.confirm(press.confirm);
    if (!goAhead) return;
  }
  yield* sendAndReport(press.step);
});
