import {
  type GameModeId,
  type Localized,
  pluralOf,
  previousGame,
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
  endStep,
  hostNightStep,
  noHostControls,
  primaryControl,
  resumeStep,
  reviewStep,
  secondaryControl,
  startStep,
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
  /** How many played questions the game can go back through once it is over; none if absent. */
  readonly reviewCount?: (view: View) => number;
}

const START: Localized = { en: "Start", ru: "Начать" };
const REVIEW: Localized = { en: "Answers on the screen", ru: "Разбор на экране" };
const NEXT_IN_REVIEW: Localized = { en: "Next question", ru: "Следующий вопрос" };
const PREVIOUS_IN_REVIEW: Localized = { en: "Previous question", ru: "Предыдущий вопрос" };
const BACK_TO_RESULTS: Localized = { en: "Back to the results", ru: "К итогам" };
const END_GAME: Localized = { en: "End game", ru: "Завершить игру" };
const RESUME_GAME: Localized = { en: "Resume game", ru: "Продолжить игру" };
const FINISH_NIGHT: Localized = { en: "Finish the night", ru: "Завершить вечер" };

const END_CONFIRM: HostConfirm = {
  title: { en: "End this game?", ru: "Завершить игру?" },
  message: {
    en: "Everyone goes to the results. Points so far are kept, and you can resume the game where it stopped.",
    ru: "Все перейдут к итогам. Очки сохранятся, и игру можно будет продолжить с того же места.",
  },
  action: END_GAME,
};

// The host's seat comes from their phone joining once; Start and End are the seat's to give.
const NO_HOST_SEAT: Localized = {
  en: "Open the room on your phone once to take the host's seat",
  ru: "Открой комнату на телефоне, чтобы занять место ведущего",
};

const nextGameLabel = (title: Localized): Localized => ({
  en: `Next: ${title.en}`,
  ru: `Дальше: ${title.ru}`,
});

const nextGameConfirm = (title: Localized): HostConfirm => ({
  title: { en: `Move on to ${title.en}?`, ru: `Перейти к игре «${title.ru}»?` },
  message: {
    en: "This game pauses where it is and everyone moves to the next one. Previous game brings it back.",
    ru: "Эта игра встанет на паузу, и все перейдут к следующей. Кнопка «Назад» вернёт её как была.",
  },
  action: nextGameLabel(title),
});

const FINISH_CONFIRM: HostConfirm = {
  title: { en: "Finish the night?", ru: "Завершить вечер?" },
  message: {
    en: "The night ends after this game. Previous game reopens it.",
    ru: "Вечер закончится на этой игре. Кнопка «Назад» откроет его снова.",
  },
  action: FINISH_NIGHT,
};

const previousGameLabel = (title: Localized): Localized => ({
  en: `Back: ${title.en}`,
  ru: `Назад: ${title.ru}`,
});

const previousGameConfirm = (title: Localized): HostConfirm => ({
  title: { en: `Back to ${title.en}?`, ru: `Вернуться к игре «${title.ru}»?` },
  message: {
    en: "It comes back exactly where it stopped. This game pauses and waits for you.",
    ru: "Она вернётся ровно с того места. Эта игра встанет на паузу и подождёт.",
  },
  action: previousGameLabel(title),
});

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

/** The night's way back to the game before, or to the last game of a finished night. */
const nightBack = (
  plan: RoomPlan | undefined,
  gameTitle: RoomHostInput<unknown>["gameTitle"],
): ReadonlyArray<HostControl<never>> => {
  if (plan === undefined) return [];
  const previous = previousGame(plan);
  if (Option.isNone(previous)) return [];
  const title = gameTitle(previous.value.gameId);
  const step = hostNightStep("Previous");
  return [
    secondaryControl("previous-game", previousGameLabel(title), step, previousGameConfirm(title)),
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

// A night's lobby can also move on or step back: a game set aside waits there to be resumed.
const lobbyControls = <View>(
  input: RoomHostInput<View>,
  seats: ReadonlyArray<Seat>,
): HostControls<never> => {
  if (!hasHostSeat(seats)) return waitingOn(NO_HOST_SEAT);
  const start = primaryControl("start", START, startStep, startWaiting(seats, input.lineup));
  const night = [
    ...nightWhilePlaying(input.plan, input.gameTitle),
    ...nightBack(input.plan, input.gameTitle),
  ];
  return { actions: [start, ...night], picks: [], note: null };
};

const endGame = secondaryControl("end-game", END_GAME, endStep, END_CONFIRM);

// Resuming takes back an End, so it is offered beside whatever the room goes on to.
const resumeGame = secondaryControl("resume-game", RESUME_GAME, resumeStep);

const playingControls = <View>(input: RoomHostInput<View>, view: View): HostControls<unknown> => {
  const game = input.game(view);
  const night = [
    ...nightWhilePlaying(input.plan, input.gameTitle),
    ...nightBack(input.plan, input.gameTitle),
  ];
  const actions = [...game.actions, ...night, endGame];
  return { ...game, actions };
};

// The host walks the big screens through the game's questions one by one; the last one leads
// back to the results, and Back to the results is there all along.
const reviewingControls = (index: number, count: number): HostControls<never> => {
  const isLast = index + 1 >= count;
  const next = isLast
    ? primaryControl("review-next", BACK_TO_RESULTS, reviewStep(null))
    : primaryControl("review-next", NEXT_IN_REVIEW, reviewStep(index + 1));
  const previous =
    index > 0
      ? [secondaryControl("review-previous", PREVIOUS_IN_REVIEW, reviewStep(index - 1))]
      : [];
  const back = isLast ? [] : [secondaryControl("review-back", BACK_TO_RESULTS, reviewStep(null))];
  return { actions: [next, ...previous, ...back], picks: [], note: null };
};

// The way into the review is what the room waits for unless a night has a game to go on to.
const reviewEntry = (
  count: number,
  night: ReadonlyArray<HostControl<never>>,
): ReadonlyArray<HostControl<never>> => {
  if (count === 0) return [];
  const step = reviewStep(0);
  const hasPrimary = night.some((control) => control.emphasis === "primary");
  return [
    hasPrimary ? secondaryControl("review", REVIEW, step) : primaryControl("review", REVIEW, step),
  ];
};

const finishedControls = <View>(
  input: RoomHostInput<View>,
  finished: Extract<RoomState<View>, { readonly _tag: "Finished" }>,
): HostControls<unknown> => {
  const count = input.reviewCount?.(finished.game) ?? 0;
  if (finished.review !== undefined && count > 0) {
    return reviewingControls(Math.min(finished.review, count - 1), count);
  }
  const night = nightWhenFinished(input.plan, input.gameTitle);
  const actions = [
    ...night,
    ...reviewEntry(count, night),
    resumeGame,
    ...nightBack(input.plan, input.gameTitle),
  ];
  return { actions, picks: [], note: null };
};

/**
 * Everything the host can do with the room as the screen sees it: the room's own steps (start,
 * end), the game's for its phase, and the game night's. The phone and every TV draw this list.
 */
export const roomHostControls = <View>(input: RoomHostInput<View>): HostControls<unknown> => {
  const { room } = input;
  if (room._tag === "Lobby") return lobbyControls(input, room.seats);
  if (room._tag === "Starting") return noHostControls;
  if (room._tag === "Playing") return playingControls(input, room.game);
  return finishedControls(input, room);
};
