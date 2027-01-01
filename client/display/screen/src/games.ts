import { Record } from "effect";
import type { Atom } from "effect/reactivity";
import {
  makeDisplaySessionAtoms,
  type DisplayKey,
  type DisplaySessionState,
} from "@partyround/client-session";
import { bigScreens } from "@partyround/games";
import { roomHostControls, type HostControls, type RoomState } from "@partyround/game-sdk";
import type { Scene, StageScreen } from "@partyround/game-sdk/screen";
import { standingsBoard, type Board, type Seats } from "@partyround/display-model";
import type { GameModeId, ImageRef, Localized, RoomPlan, UiLocale } from "@partyround/schema";

import { screenOfSession } from "./project-screen.ts";
import { gameStageOf, type GameStage, type RoomCard, type TvScreen } from "./tv-screen.ts";

/** What a display does with one registered game: open its socket and show its views. */
export interface DisplayedGame {
  readonly mode: GameModeId;
  readonly title: Localized;
  readonly session: (key: DisplayKey) => Atom.Atom<DisplaySessionState<unknown>>;
  readonly liveScreen: (get: Atom.AtomContext, card: RoomCard, key: DisplayKey) => TvScreen;
  /** The game's demo moments, each built from the time it goes on screen. */
  readonly demo: ReadonlyArray<(startedAt: number) => GameStage>;
  /** What the host can do with the room this display shows, once its view has arrived. */
  readonly hostControls: (
    get: Atom.AtomContext,
    key: DisplayKey,
    plan: RoomPlan | undefined,
  ) => HostControls<unknown> | null;
}

const titleOfGame = (mode: GameModeId): Localized =>
  bigScreens[mode].use((_, __, bigScreen) => bigScreen.title);

/**
 * What the host can do with a room of `mode`, from any screen that holds the room's view: the
 * host's phone (its player view) or a TV (the display view). Every game uses one view type for
 * both, so the game's own controls read either.
 */
export const hostControlsFor = (
  mode: GameModeId,
  room: RoomState<unknown>,
  plan: RoomPlan | undefined,
): HostControls<unknown> =>
  bigScreens[mode].use((_, game, bigScreen) =>
    roomHostControls({
      room: room as RoomState<Parameters<typeof bigScreen.host>[0]>,
      plan,
      lineup: game,
      game: bigScreen.host,
      gameTitle: titleOfGame,
      ...(bigScreen.review === undefined ? {} : { reviewCount: bigScreen.review.count }),
    }),
  );

// Built once per game, inside the registry's entry, where its view type is known.
const displayedGame = (entry: (typeof bigScreens)[keyof typeof bigScreens]): DisplayedGame =>
  entry.use((mode, game, bigScreen) => {
    const atoms = makeDisplaySessionAtoms(game);
    const stageOf = (view: Parameters<typeof bigScreen.screen>[0]) =>
      gameStageOf(mode, bigScreen, view);
    return {
      mode,
      title: bigScreen.title,
      session: atoms.session,
      liveScreen: (get, card, key) => screenOfSession(card, get(atoms.session(key)), stageOf),
      demo: bigScreen.demo.map((beat) => (startedAt: number) => stageOf(beat(startedAt))),
      hostControls: (get, key, plan) => {
        const session = get(atoms.session(key));
        if (session.screen._tag !== "Showing") return null;
        return hostControlsFor(mode, session.screen.view.room, plan);
      },
    };
  });

/** Every registered game as a display shows it, in the registry's order. */
export const displayedGames = Record.map(bigScreens, displayedGame);

export const gameTitleOf = (stage: GameStage, locale: UiLocale): string =>
  stage.show((bigScreen) => bigScreen.title[locale]);

export const gameEyebrowOf = (stage: GameStage, locale: UiLocale): string =>
  stage.show((bigScreen, view) => bigScreen.eyebrow(view, locale));

export const boardOf = (stage: GameStage, seats: Seats): Board =>
  standingsBoard(
    stage.show((bigScreen, view) => bigScreen.standings(view, seats)),
    seats,
  );

/** What the platforms draw for a game: its moment as screen primitives. */
export const stageScreenOf = (stage: GameStage, scene: Scene): StageScreen =>
  stage.show((bigScreen, view) => bigScreen.screen(view, scene));

export const picturesAheadOf = (stage: GameStage): ReadonlyArray<ImageRef> =>
  stage.show((bigScreen, view) => bigScreen.picturesAhead(view));

/**
 * The language a room's screens speak, in every stage: the room's own, set by its host, and the
 * device's when the room does not say. A pack in another language changes only its content, so
 * switching to the next game never switches the TV's language.
 */
export const screenLocaleOf = (room: UiLocale | undefined, device: UiLocale): UiLocale =>
  room ?? device;

/** The language of everything on the TV, its own controls included: a room's, else the device's. */
export const tvLocaleOf = (screen: TvScreen, device: UiLocale): UiLocale =>
  screen._tag === "InRoom" ? screenLocaleOf(screen.room.language, device) : device;
