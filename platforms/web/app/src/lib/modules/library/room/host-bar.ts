import type { HostConfirm, HostControl, HostControls } from "@partyround/game-sdk";
import type { UiLocale } from "@partyround/schema";

/**
 * The controls the room's host bar shows. The page already draws each moment's main step where
 * the play is (Start in the lobby, Next round, Begin), so the bar takes every secondary step
 * (End game, Resume, Show the answer) and the game night's moves, which no game draws.
 */
export const barControls = (controls: HostControls<unknown>): ReadonlyArray<HostControl<unknown>> =>
  controls.actions.filter(
    (control) => control.emphasis === "secondary" || control.step._tag === "Night",
  );

/** The system alert's text: its title over its message, in the reader's language. */
export const confirmText = (confirm: HostConfirm, locale: UiLocale): string =>
  `${confirm.title[locale]}\n\n${confirm.message[locale]}`;
