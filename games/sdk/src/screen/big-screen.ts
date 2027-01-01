import type { ImageRef, Localized, UiLocale } from "@partyround/schema";
import type { HostControls } from "../host/host-control";
import { findSeat, type Seat } from "../seat";
import type { StageScreen } from "./stage-screen";
import type { Standings } from "./standings";

export type Seats = ReadonlyArray<Seat>;

/** What the room adds to a game's view on the big screen. */
export interface Scene {
  readonly seats: Seats;
  /** The room's timer for this moment, when the game set one. */
  readonly timerEndsAt: number | null;
  /**
   * The language the screen speaks: the game's own content language when it has one (see
   * `BigScreen.language`), otherwise the TV's setting or the web page's locale.
   */
  readonly locale: UiLocale;
}

/** One demo moment, built from the time it goes on screen so its timers count down live. */
export type DemoBeat<View> = (startedAt: number) => View;

/** Every game's public view is a tagged union; the tag names the moment it is in. */
export interface TaggedView {
  readonly _tag: string;
}

/** Everything a game tells the big screens about its public view. */
export interface BigScreen<View extends TaggedView> {
  /** The game's name, in the header. */
  readonly title: Localized;
  /** What the stage is about, after the title: "Question 3 of 10". */
  readonly eyebrow: (view: View, locale: UiLocale) => string;
  readonly screen: (view: View, scene: Scene) => StageScreen;
  /** The side board and the final podium. */
  readonly standings: (view: View, seats: Seats) => Standings;
  /** Pictures the next moments show, so a screen loads them before they are needed. */
  readonly picturesAhead: (view: View) => ReadonlyArray<ImageRef>;
  readonly demo: ReadonlyArray<DemoBeat<View>>;
  /** What the host can do in this moment, from a TV linked to them or their phone. */
  readonly host: (view: View) => HostControls<unknown>;
  /** The played questions, for the host to step through once the game is over. */
  readonly review?: BigScreenReview<View>;
  /**
   * The language the game's questions are written in, when the view knows it. The TV then
   * speaks it too, so a Russian board never sits under an English frame.
   */
  readonly language?: (view: View) => UiLocale | undefined;
}

/** How a game's played questions look on the big screen, one at a time, after the game. */
export interface BigScreenReview<View> {
  /** How many questions there are to go through. */
  readonly count: (view: View) => number;
  /** What the stage is about: "Review · 3 of 12". */
  readonly eyebrow: (view: View, index: number, locale: UiLocale) => string;
  /** The question at `index`, oldest first, with its answer and who got it. */
  readonly screen: (view: View, index: number, scene: Scene) => StageScreen;
}

export const defineBigScreen = <View extends TaggedView>(bigScreen: BigScreen<View>) => bigScreen;

const UNKNOWN_PLAYER: Localized = { en: "A player", ru: "Игрок" };

/** A seated player's name, for the lines a screen prints. */
export const seatNameOf = (seats: Seats, playerId: string, locale: UiLocale): string =>
  findSeat(seats, playerId)?.name ?? UNKNOWN_PLAYER[locale];

/** A big screen watches as nobody, so no projection treats any player as "me". */
export const NOBODY = "";
