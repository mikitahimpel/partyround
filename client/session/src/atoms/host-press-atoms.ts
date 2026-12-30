import { Context, Effect } from "effect";
import type { Atom } from "effect/reactivity";
import {
  ClientMessage,
  pressOf,
  type HostConfirm,
  type HostControl,
  type HostStep,
  type NightMove,
  type RoomCommand,
} from "@partyround/game-sdk";
import type { GameModeId, Localized } from "@partyround/schema";
import type { RoomKey } from "../room/room-key";
import type { ActionError } from "../room/session-errors";
import { roomAtom } from "./api-atoms";
import { ApiClient } from "./api-client";
import { anyRoomSession } from "./room-sessions";

/** How a screen asks the host before a risky step, and says why a step has to wait. */
export interface HostDialogShape {
  /** The system alert with Cancel; succeeds with whether the host went ahead. */
  readonly confirm: (confirm: HostConfirm) => Effect.Effect<boolean>;
  readonly explain: (message: Localized) => Effect.Effect<void>;
}

export class HostDialog extends Context.Service<HostDialog, HostDialogShape>()("HostDialog") {}

/** Where each kind of host step goes from the host's own phone. */
export interface HostSend<E> {
  readonly room: (command: RoomCommand) => Effect.Effect<void, E>;
  readonly game: (action: unknown) => Effect.Effect<void, E>;
  readonly night: (move: NightMove) => Effect.Effect<void, E>;
}

export const sendHostStep = <E>(step: HostStep<unknown>, send: HostSend<E>) => {
  switch (step._tag) {
    case "Room":
      return send.room(step.command);
    case "Game":
      return send.game(step.action);
    case "Night":
      return send.night(step.move);
  }
};

/**
 * Pressing a host control: say what a waiting step waits for, ask before a risky one, and
 * send the rest. Cancelling the alert sends nothing.
 */
export const pressHostControl = Effect.fnUntraced(function* <E>(
  control: HostControl<unknown>,
  send: HostSend<E>,
) {
  const dialog = yield* HostDialog;
  const pressed = pressOf(control);
  if (pressed._tag === "Explain") return yield* dialog.explain(pressed.message);
  if (pressed._tag === "Confirm") {
    const goAhead = yield* dialog.confirm(pressed.confirm);
    if (!goAhead) return;
  }
  yield* sendHostStep(pressed.step, send);
});

export interface HostPress {
  readonly mode: GameModeId;
  readonly key: RoomKey;
  readonly roomCode: string;
  readonly control: HostControl<unknown>;
  readonly dialog: HostDialogShape;
}

/**
 * The host's phone pressing a control: room and game steps over the room's socket, the game
 * night's moves over HTTP. A night move changes the room's plan without a socket message, so
 * the room is read again afterwards.
 */
export const hostPressAtom = ApiClient.runtime.fn(
  Effect.fnUntraced(function* (press: HostPress, get: Atom.FnContext) {
    const client = yield* ApiClient;
    const session = anyRoomSession(press.mode);
    const params = { params: { code: press.roomCode } };
    const moveNight = (move: NightMove) =>
      move === "Previous" ? client.library.previousGame(params) : client.library.nextGame(params);
    type SendError = ActionError | Effect.Error<ReturnType<typeof moveNight>>;
    const send: HostSend<SendError> = {
      room: (command: RoomCommand) => session.send(press.key, ClientMessage.Room({ command }), get),
      game: (action: unknown) => session.send(press.key, ClientMessage.Game({ action }), get),
      night: (move: NightMove) =>
        moveNight(move).pipe(
          Effect.andThen(Effect.sync(() => get.refresh(roomAtom(press.roomCode)))),
        ),
    };
    yield* pressHostControl(press.control, send).pipe(
      Effect.provideService(HostDialog, press.dialog),
    );
  }),
);
