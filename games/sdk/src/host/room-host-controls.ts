import {
  type GameModeId,
  type Localized,
  pluralOf,
  type RoomPlan,
  upcomingGame,
} from "@partyround/schema";
import { Option } from "effect";
import { playingSeats, type Lineup, type Seat } from "../seat";
import type { RoomState } from "../room/room-state";
import {
  type HostConfirm,
  type HostControl,
  type HostControls,
  hostNightStep,
  noHostControls,
  primaryControl,
  hostRoomStep,
  secondaryControl,
  waitingOn,
} from "./host-control";

export interface RoomHostInput<View> {
  readonly room: RoomState<View>;
  readonly plan: RoomPlan | undefined;
  readonly lineup: Lineup;
  /** The game's own controls for its public view. */
  readonly game: (view: View) => HostControls<unknown>;
  /** A game's name, for "Next: Quiz". */
  readonly gameTitle: (gameId: GameModeId) => Localized;
}

const START: Localized = { en: "Start", ru: "Начать" };
const END_GAME: Localized = { en: "End game", ru: "Завершить игру" };
const FINISH_NIGHT: Localized = { en: "Finish the night", ru: "Завершить вечер" };

const END_CONFIRM: HostConfirm = {
  title: { en: "End this game?", ru: "Завершить игру?" },
  message: {
    en: "Everyone goes to the results. Points so far are kept.",
    ru: "Все перейдут к итогам. Набранные очки сохранятся.",
  },
  action: END_GAME,
};

// The host's seat comes from their phone joining once; Start and End are the seat's to give.
const NO_HOST_SEAT: Localized = {
  en: "Open the room on your phone once to take the host's seat",
  ru: "Откройте комнату на телефоне, чтобы занять место ведущего",
};

const nextGameLabel = (title: Localized): Localized => ({
  en: `Next: ${title.en}`,
  ru: `Дальше: ${title.ru}`,
});

const nextGameConfirm = (title: Localized): HostConfirm => ({
  title: { en: `Move on to ${title.en}?`, ru: `Перейти к игре «${title.ru}»?` },
  message: {
    en: "This game stops here and everyone moves to the next one.",
    ru: "Эта игра остановится, и все перейдут к следующей.",
  },
  action: nextGameLabel(title),
});

const FINISH_CONFIRM: HostConfirm = {
  title: { en: "Finish the night?", ru: "Завершить вечер?" },
  message: {
    en: "This game stops here and the night ends.",
    ru: "Эта игра остановится, и вечер закончится.",
  },
  action: FINISH_NIGHT,
};

const players = (count: number) => pluralOf("en", count, { one: "player", other: "players" });

const needPlayers = (count: number): Localized => ({
  en: `Need ${count} more ${players(count)}`,
  ru: `Нужно ещё игроков: ${count}`,
});

const waitingForReady = (count: number): Localized => ({
  en: `Waiting for ${count} ${players(count)} to get ready`,
  ru: `Ещё не готовы: ${count}`,
});

/** Why Start cannot go yet, or null when it can. Mirrors the room's own start rule. */
export const startWaiting = (seats: ReadonlyArray<Seat>, lineup: Lineup): Localized | null => {
  const players = playingSeats(seats, lineup.host);
  if (players.length < lineup.minPlayers) return needPlayers(lineup.minPlayers - players.length);
  const notReady = players.filter((seat) => seat.readiness !== "ready").length;
  if (notReady > 0) return waitingForReady(notReady);
  return null;
};

const hasHostSeat = (seats: ReadonlyArray<Seat>) => seats.some((seat) => seat.role === "host");

const lobbyControls = (seats: ReadonlyArray<Seat>, lineup: Lineup): HostControls<never> => {
  if (!hasHostSeat(seats)) return waitingOn(NO_HOST_SEAT);
  const start = primaryControl(
    "start",
    START,
    hostRoomStep({ _tag: "Start" }),
    startWaiting(seats, lineup),
  );
  return { actions: [start], picks: [], note: null };
};

/** The night's way on while a game runs: it leaves a game in the middle, so it asks first. */
const nightWhilePlaying = (
  plan: RoomPlan | undefined,
  gameTitle: RoomHostInput<unknown>["gameTitle"],
): ReadonlyArray<HostControl<never>> => {
  if (plan?._tag !== "Playing") return [];
  const upcoming = upcomingGame(plan);
  if (Option.isNone(upcoming)) {
    return [secondaryControl("next-game", FINISH_NIGHT, hostNightStep("Next"), FINISH_CONFIRM)];
  }
  const title = gameTitle(upcoming.value.gameId);
  return [
    secondaryControl(
      "next-game",
      nextGameLabel(title),
      hostNightStep("Next"),
      nextGameConfirm(title),
    ),
  ];
};

/** The night's way on once a game is over: what the room waits for, so it is primary. */
const nightWhenFinished = (
  plan: RoomPlan | undefined,
  gameTitle: RoomHostInput<unknown>["gameTitle"],
): ReadonlyArray<HostControl<never>> => {
  if (plan?._tag !== "Playing") return [];
  const upcoming = upcomingGame(plan);
  if (Option.isNone(upcoming)) {
    return [primaryControl("next-game", FINISH_NIGHT, hostNightStep("Next"))];
  }
  const title = gameTitle(upcoming.value.gameId);
  return [primaryControl("next-game", nextGameLabel(title), hostNightStep("Next"))];
};

const endGame = secondaryControl("end-game", END_GAME, hostRoomStep({ _tag: "End" }), END_CONFIRM);

const playingControls = <View>(input: RoomHostInput<View>, view: View): HostControls<unknown> => {
  const game = input.game(view);
  const actions = [...game.actions, ...nightWhilePlaying(input.plan, input.gameTitle), endGame];
  return { ...game, actions };
};

/**
 * Everything the host can do with the room as the screen sees it: the room's own steps (start,
 * end), the game's for its phase, and the game night's. The phone and every TV draw this list.
 */
export const roomHostControls = <View>(input: RoomHostInput<View>): HostControls<unknown> => {
  const { room } = input;
  if (room._tag === "Lobby") return lobbyControls(room.seats, input.lineup);
  if (room._tag === "Starting") return noHostControls;
  if (room._tag === "Playing") return playingControls(input, room.game);
  const actions = nightWhenFinished(input.plan, input.gameTitle);
  return { actions, picks: [], note: null };
};
