import { Data } from "effect";
import type { BoardModel } from "@partyround/game-board";
import type { QuizModel } from "@partyround/game-quiz";
import type { WhoAmIModel } from "@partyround/game-who-am-i";
import type { QuizTeamMode } from "@partyround/schema";
import type { RoomSignal } from "$lib/modules/room";
import * as board from "./board-fixtures";
import * as quiz from "./quiz-fixtures";
import * as whoAmI from "./who-am-i-fixtures";

type WhoAmIStatus = "planning" | "playing" | "round-ended" | "finished";
type QuizStatus = "planning" | "playing" | "round-ended" | "finished";

export type PreviewBody = Data.TaggedEnum<{
  /** `inGame`: a running room reloading, which loads in the game's layout. */
  Loading: { readonly inGame: boolean };
  LoadError: {};
  Lobby: {
    readonly isAdmin: boolean;
    readonly isStarting: boolean;
    // No game on the room's table yet: the lobby offers the first one.
    readonly betweenGames?: boolean;
    // Games waiting in the room's queue.
    readonly queued?: boolean;
  };
  WhoAmI: {
    readonly status: WhoAmIStatus;
    readonly model: WhoAmIModel;
    readonly isAdmin: boolean;
  };
  Quiz: {
    readonly status: QuizStatus;
    readonly model: QuizModel;
    readonly isAdmin: boolean;
    readonly teamMode: QuizTeamMode;
  };
  Board: { readonly model: BoardModel };
}>;

export const PreviewBody = Data.taggedEnum<PreviewBody>();

export interface PreviewScreen {
  readonly id: string;
  readonly title: string;
  readonly mode: "Who Am I" | "Quiz" | "Board";
  readonly signal: RoomSignal;
  readonly body: PreviewBody;
}

const whoAmIScreen = (
  id: string,
  title: string,
  status: WhoAmIStatus,
  model: WhoAmIModel,
  isAdmin = true,
): PreviewScreen => ({
  id,
  title,
  mode: "Who Am I",
  signal: "live",
  body: PreviewBody.WhoAmI({ status, model, isAdmin }),
});

const quizScreen = (
  id: string,
  title: string,
  status: QuizStatus,
  model: QuizModel,
  options: { readonly isAdmin?: boolean; readonly teamMode?: QuizTeamMode } = {},
): PreviewScreen => ({
  id,
  title,
  mode: "Quiz",
  signal: "live",
  body: PreviewBody.Quiz({
    status,
    model,
    isAdmin: options.isAdmin ?? true,
    teamMode: options.teamMode ?? "ffa",
  }),
});

const boardScreen = (id: string, title: string, model: BoardModel): PreviewScreen => ({
  id,
  title,
  mode: "Board",
  signal: "live",
  body: PreviewBody.Board({ model }),
});

export const PREVIEW_SCREENS: ReadonlyArray<PreviewScreen> = [
  {
    id: "loading",
    title: "Room loading",
    mode: "Who Am I",
    signal: "syncing",
    body: PreviewBody.Loading({ inGame: false }),
  },
  {
    id: "loading-game",
    title: "Room loading, game running",
    mode: "Quiz",
    signal: "syncing",
    body: PreviewBody.Loading({ inGame: true }),
  },
  {
    id: "loading-night",
    title: "Room loading, a game night's game running, host",
    mode: "Quiz",
    signal: "syncing",
    body: PreviewBody.Loading({ inGame: true }),
  },
  {
    id: "load-error",
    title: "Room failed to load",
    mode: "Who Am I",
    signal: "offline",
    body: PreviewBody.LoadError(),
  },
  {
    id: "lobby-first-game",
    title: "Lobby, host, no game chosen yet",
    mode: "Who Am I",
    signal: "live",
    body: PreviewBody.Lobby({ isAdmin: true, isStarting: false, betweenGames: true }),
  },
  {
    id: "lobby-queue",
    title: "Lobby, host, games queued",
    mode: "Who Am I",
    signal: "live",
    body: PreviewBody.Lobby({ isAdmin: true, isStarting: false, betweenGames: true, queued: true }),
  },
  {
    id: "lobby-first-game-guest",
    title: "Lobby, guest, no game chosen yet",
    mode: "Who Am I",
    signal: "live",
    body: PreviewBody.Lobby({ isAdmin: false, isStarting: false, betweenGames: true }),
  },
  {
    id: "lobby-host",
    title: "Lobby, host",
    mode: "Who Am I",
    signal: "live",
    body: PreviewBody.Lobby({ isAdmin: true, isStarting: false }),
  },
  {
    id: "lobby-guest",
    title: "Lobby, guest",
    mode: "Who Am I",
    signal: "reconnecting",
    body: PreviewBody.Lobby({ isAdmin: false, isStarting: false }),
  },
  whoAmIScreen("whoami-writing", "Who Am I: write a role", "planning", whoAmI.whoAmIWriting),
  whoAmIScreen("whoami-written", "Who Am I: waiting for roles", "planning", whoAmI.whoAmIWritten),
  whoAmIScreen("whoami-my-turn", "Who Am I: your turn", "playing", whoAmI.whoAmIMyTurn),
  whoAmIScreen("whoami-their-turn", "Who Am I: their turn", "playing", whoAmI.whoAmITheirTurn),
  whoAmIScreen("whoami-missed", "Who Am I: a miss passes the turn", "playing", whoAmI.whoAmIMissed),
  whoAmIScreen("whoami-hit", "Who Am I: you guessed your role", "playing", whoAmI.whoAmIHit),
  whoAmIScreen("whoami-round-over", "Who Am I: round over", "round-ended", whoAmI.whoAmIRoundOver),
  whoAmIScreen("whoami-finished", "Who Am I: podium", "finished", whoAmI.whoAmIRoundOver),
  quizScreen("quiz-planning-host", "Quiz: host builds the quiz", "planning", quiz.quizPlanning),
  quizScreen("quiz-planning-guest", "Quiz: guest waits", "planning", quiz.quizPlanning, {
    isAdmin: false,
  }),
  quizScreen("quiz-single", "Quiz: single choice", "playing", quiz.quizAnswering),
  quizScreen("quiz-answered", "Quiz: answer sent", "playing", quiz.quizAnswered),
  quizScreen("quiz-multi", "Quiz: multiple choice", "playing", quiz.quizMultiSelect),
  quizScreen("quiz-text", "Quiz: typed answer", "playing", quiz.quizTextInput),
  quizScreen("quiz-round-over", "Quiz: round standings", "round-ended", quiz.quizRoundOver),
  quizScreen("quiz-teams", "Quiz: team standings", "round-ended", quiz.quizTeamsRoundOver, {
    teamMode: "teams",
  }),
  quizScreen("quiz-finished", "Quiz: podium", "finished", quiz.quizRoundOver),
  boardScreen("board-setup-host", "Board: host opens the board", board.boardSetup),
  boardScreen("board-setup-guest", "Board: player waits", board.boardSetupGuest),
  boardScreen("board-picking", "Board: your pick", board.boardPicking),
  boardScreen("board-picking-host", "Board: host watches the pick", board.boardPickingHost),
  boardScreen("board-picking-long", "Board: long themes, one played", board.boardPickingLongThemes),
  boardScreen(
    "board-picking-round-2",
    "Board: the second round's grid",
    board.boardPickingSecondRound,
  ),
  boardScreen("board-reading", "Board: question read out", board.boardReading),
  boardScreen("board-reading-host", "Board: the host reads", board.boardReadingHost),
  boardScreen("board-open-host", "Board: buzzers open, host view", board.boardOpenHost),
  boardScreen("board-buzzing", "Board: buzzers open", board.boardBuzzing),
  boardScreen("board-judging", "Board: host judges", board.boardJudging),
  boardScreen("board-answering", "Board: the player who buzzed answers", board.boardAnswering),
  boardScreen("board-revealed", "Board: answer shown", board.boardRevealed),
  boardScreen("board-gift", "Board: a gift", board.boardGifting),
  boardScreen("board-bid", "Board: a bid", board.boardBidding),
  boardScreen("board-unanswered", "Board: nobody answered", board.boardUnanswered),
  boardScreen("board-final-wager", "Board: final wager", board.boardFinalWager),
  boardScreen("board-final-answer", "Board: final answer", board.boardFinalAnswer),
  boardScreen("board-final-judging", "Board: host judges the final", board.boardFinalJudging),
  boardScreen("board-finished", "Board: final scores", board.boardFinished),
];

export const previewScreenById = (id: string): PreviewScreen | undefined =>
  PREVIEW_SCREENS.find((screen) => screen.id === id);
