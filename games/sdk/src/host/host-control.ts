import { Schema } from "effect";
import type { Localized } from "@partyround/schema";
import { ReviewIndex } from "../room/room-state";

/** The room steps a host takes; readiness stays each player's own. */
export const HostRoomCommand = Schema.TaggedUnion({
  Start: {},
  End: {},
  Resume: {},
  Review: { index: Schema.NullOr(ReviewIndex) },
});
export type HostRoomCommand = typeof HostRoomCommand.Type;

/** Where a game night goes from the game it is on. */
export const NightMove = Schema.Literals(["Next", "Previous"]);
export type NightMove = typeof NightMove.Type;

/** A host step on the wire, with the game's action schema (`Schema.Unknown` in transit). */
export const makeHostStepSchema = <S extends Schema.Top>(action: S) =>
  Schema.TaggedUnion({
    Room: { command: HostRoomCommand },
    Game: { action },
    Night: { move: NightMove },
  });

/**
 * One thing the host can make happen. A screen sends it the way its platform can: the host's
 * phone over its room socket (and the night over HTTP), a TV linked to the host over its own
 * endpoint. The game's codec checks a `Game` action on the server either way.
 */
export const HostStep = makeHostStepSchema(Schema.Unknown);
type AnyHostStep = typeof HostStep.Type;
type GameStep = Extract<AnyHostStep, { readonly _tag: "Game" }>;

/** A host step whose game action has the game's own type. */
export type HostStep<Action = unknown> =
  | Exclude<AnyHostStep, GameStep>
  | (Omit<GameStep, "action"> & { readonly action: Action });

/** The system alert a dangerous step asks through first; Cancel is always its other button. */
export interface HostConfirm {
  readonly title: Localized;
  readonly message: Localized;
  /** The button that goes ahead: "End game". */
  readonly action: Localized;
}

/**
 * A button on the host's bar. `primary` is the one the phase is waiting for: the filled button,
 * where focus starts, and what Play/Pause presses. A dangerous step is never primary.
 */
export interface HostControl<Action> {
  /** Stable across phases and screens, so focus can stay on it: "next-round". */
  readonly id: string;
  readonly label: Localized;
  readonly step: HostStep<Action>;
  readonly emphasis: "primary" | "secondary";
  readonly confirm: HostConfirm | null;
  /**
   * Why the step cannot go yet ("Waiting for 2 players"). The control stays on the bar, so the
   * host learns what is missing; pressing it explains instead of sending.
   */
  readonly waiting: Localized | null;
  /** A moment that stays up for a while first: the step waits, a long press skips the wait. */
  readonly hold: HostHold<Action> | null;
}

/**
 * Players asked for time to read a revealed answer and a round's results before a quick host
 * moves on. Until `until` the control counts down; a long press sends `skip` instead, which the
 * game accepts early. The screens and the game read the same moment, so they agree.
 */
export interface HostHold<Action> {
  /** When the plain step may go, on the room's clock (ms). */
  readonly until: number;
  /** The same step marked early, for a host who holds the button down. */
  readonly skip: HostStep<Action>;
}

/** Long enough to read a revealed answer, its explanation and who got it. */
export const ANSWER_HOLD_MS = 4_000;
/** Long enough to find yourself in a round's table of names and points. */
export const RESULTS_HOLD_MS = 6_000;

/** Whether a plain step comes too soon: before the hold ends, and not marked early. */
export const isTooSoon = (
  heldUntil: number | undefined,
  early: boolean | undefined,
  now: number,
): boolean => heldUntil !== undefined && early !== true && now < heldUntil;

/** Whether the control is still counting down at `now`. */
export const isHeld = (control: HostControl<unknown>, now: number): boolean =>
  control.hold !== null && now < control.hold.until;

/** The control with a hold; as it was when the moment has none (a game saved before holds). */
export const heldControl = <Action>(
  control: HostControl<Action>,
  until: number | undefined,
  skip: HostStep<Action>,
): HostControl<Action> => (until === undefined ? control : { ...control, hold: { until, skip } });

/** A cell the host picks on the stage itself, such as a question on a board. */
export interface HostPick<Action> {
  /** The key of the stage element it sits on. */
  readonly key: string;
  readonly label: Localized;
  readonly step: HostStep<Action>;
}

/** The key of a cell in a `Grid` block, by its column and its row: "2:0". */
export const gridCellKey = (column: number, row: number) => `${column}:${row}`;

/** What the host can do in one moment: the bar, and cells to pick when the stage has them. */
export interface HostControls<Action> {
  readonly actions: ReadonlyArray<HostControl<Action>>;
  readonly picks: ReadonlyArray<HostPick<Action>>;
  /** A line in place of the bar when the moment waits on phones: "Players are answering". */
  readonly note: Localized | null;
}

export const noHostControls: HostControls<never> = { actions: [], picks: [], note: null };

/** A moment the host only watches, with a line saying who it is waiting for. */
export const waitingOn = (note: Localized): HostControls<never> => ({
  actions: [],
  picks: [],
  note,
});

export const hostGameStep = <Action>(action: Action): HostStep<Action> => ({
  ...HostStep.cases.Game.make({ action }),
  action,
});

export const hostRoomStep = (command: HostRoomCommand): HostStep<never> =>
  HostStep.cases.Room.make({ command });

export const hostNightStep = (move: NightMove): HostStep<never> =>
  HostStep.cases.Night.make({ move });

export const startStep = hostRoomStep(HostRoomCommand.cases.Start.make({}));
export const endStep = hostRoomStep(HostRoomCommand.cases.End.make({}));
export const resumeStep = hostRoomStep(HostRoomCommand.cases.Resume.make({}));
/** Show a played question on the big screens, or go back to the results with null. */
export const reviewStep = (index: number | null) =>
  hostRoomStep(HostRoomCommand.cases.Review.make({ index }));

export const primaryControl = <Action>(
  id: string,
  label: Localized,
  step: HostStep<Action>,
  waiting: Localized | null = null,
): HostControl<Action> => ({
  id,
  label,
  step,
  emphasis: "primary",
  confirm: null,
  waiting,
  hold: null,
});

export const secondaryControl = <Action>(
  id: string,
  label: Localized,
  step: HostStep<Action>,
  confirm: HostConfirm | null = null,
): HostControl<Action> => ({
  id,
  label,
  step,
  emphasis: "secondary",
  confirm,
  waiting: null,
  hold: null,
});

/** The control Play/Pause presses: the primary one, when it can go and asks nothing. */
export const playPauseControl = <Action>(
  controls: HostControls<Action>,
): HostControl<Action> | undefined =>
  controls.actions.find(
    (control) =>
      control.emphasis === "primary" && control.confirm === null && control.waiting === null,
  );

/**
 * Where focus starts on the bar: the primary control. Without one, focus starts on the board's
 * cells when there are some (undefined here), else on the bar's first control.
 */
export const firstFocusedControl = <Action>(
  controls: HostControls<Action>,
): HostControl<Action> | undefined => {
  const primary = controls.actions.find((control) => control.emphasis === "primary");
  if (primary !== undefined) return primary;
  return controls.picks.length > 0 ? undefined : controls.actions[0];
};
