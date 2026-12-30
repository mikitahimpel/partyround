import { Context, Data, Effect, Schema } from "effect";
import type { Atom } from "effect/reactivity";
import {
  pressOf,
  RejectionReason,
  type HostConfirm,
  type HostControl,
  type HostPress,
  type HostStep,
  type NightMove,
  type ServerRejectionReason,
} from "@partyround/game-sdk";
import type { TvNotHostReason } from "@partyround/protocol-display";
import type { GameModeId, Localized } from "@partyround/schema";
import type { RoomKey } from "../room/room-key";
import { ActionRejected } from "../room/session-errors";
import { roomAtom } from "./api-atoms";
import { ApiClient } from "./api-client";
import { anyRoomSession } from "./room-sessions";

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
export interface HostDialogShape {
  /** Asks before a risky step; Cancel, Menu, Back and Escape all answer false. */
  readonly confirm: (confirm: HostConfirm) => Effect.Effect<boolean>;
  /** Says why a step waits or did not go through. */
  readonly tell: (title: Localized, message: Localized) => Effect.Effect<void>;
}

export class HostDialog extends Context.Service<HostDialog, HostDialogShape>()("HostDialog") {}

/** Takes a step to the room: the host's phone over its socket, a TV over its own endpoint. */
export class HostSender extends Context.Service<
  HostSender,
  { readonly send: (step: HostStep<unknown>) => Effect.Effect<void, HostStepFailure> }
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

const isRejection = Schema.is(RejectionReason);

/**
 * The room's refusal as a failure the screen can say. A malformed message is the client's own
 * fault, not something the host can act on, so it reads as a step the game cannot take.
 */
export const failureOfRejection = (reason: ServerRejectionReason): HostStepFailure =>
  HostStepFailure.Refused({ reason: isRejection(reason) ? reason : "Invalid" });

const sendAndReport = Effect.fn("sendAndReport")(function* (step: HostStep<unknown>) {
  const sender = yield* HostSender;
  const dialog = yield* HostDialog;
  yield* sender
    .send(step)
    .pipe(Effect.catch((failure) => dialog.tell(DID_NOT_GO, failureMessage(failure))));
});

/**
 * A press on a host control, the same on the phone, the web display and the Apple TV: a
 * waiting control explains itself, a risky one asks first, and a refusal is explained in the
 * screen's language. Cancelling the alert sends nothing.
 */
export const pressHost = Effect.fn("pressHost")(function* (press: HostPress) {
  const dialog = yield* HostDialog;
  if (press._tag === "Explain") return yield* dialog.tell(NOT_YET, press.message);
  if (press._tag === "Confirm") {
    const goAhead = yield* dialog.confirm(press.confirm);
    if (!goAhead) return;
  }
  yield* sendAndReport(press.step);
});

export interface PhoneHostPress {
  readonly mode: GameModeId;
  readonly key: RoomKey;
  readonly roomCode: string;
  readonly control: HostControl<unknown>;
  readonly dialog: HostDialogShape;
}

// A refusal comes back over the socket with the room's reason; anything else (a timeout, a
// failed night move over HTTP) reads as the room not answering.
const phoneFailure = (error: unknown): HostStepFailure =>
  error instanceof ActionRejected
    ? failureOfRejection(error.reason)
    : HostStepFailure.Unreachable();

/**
 * The host's phone pressing a control. A room or game step is already the message the room's
 * socket takes; the game night's moves go over HTTP. A night move changes the room's plan
 * without a socket message, so the room is read again afterwards.
 */
export const hostPressAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* (press: PhoneHostPress, get: Atom.FnContext) {
    const client = yield* ApiClient;
    const session = anyRoomSession(press.mode);
    const params = { params: { code: press.roomCode } };
    const refreshRoom = Effect.sync(() => get.refresh(roomAtom(press.roomCode)));
    const moveNight = (move: NightMove) =>
      move === "Previous"
        ? client.library.previousGame(params).pipe(Effect.andThen(refreshRoom))
        : client.library.nextGame(params).pipe(Effect.andThen(refreshRoom));
    const send = (step: HostStep<unknown>) =>
      (step._tag === "Night" ? moveNight(step.move) : session.send(press.key, step, get)).pipe(
        Effect.mapError(phoneFailure),
      );
    yield* pressHost(pressOf(press.control)).pipe(
      Effect.provideService(HostDialog, press.dialog),
      Effect.provideService(HostSender, { send }),
    );
  }),
);
