import type { QuizModel } from "@partyround/game-quiz";
import type { SignalModel } from "@partyround/game-signal";
import type { WhoAmIModel } from "@partyround/game-who-am-i";
import type { QuizTeamMode } from "@partyround/schema";
import type { RoomSignal } from "$lib/modules/room";
import * as quiz from "./quiz-fixtures";
import * as signal from "./signal-fixtures";
import * as whoAmI from "./who-am-i-fixtures";

type WhoAmIStatus = "planning" | "playing" | "round-ended" | "finished";
type QuizStatus = "planning" | "playing" | "round-ended" | "finished";

export type PreviewBody =
  | { readonly _tag: "Loading" }
  | { readonly _tag: "LoadError" }
  | { readonly _tag: "Lobby"; readonly isAdmin: boolean; readonly isStarting: boolean }
  | {
      readonly _tag: "WhoAmI";
      readonly status: WhoAmIStatus;
      readonly model: WhoAmIModel;
      readonly isAdmin: boolean;
    }
  | {
      readonly _tag: "Quiz";
      readonly status: QuizStatus;
      readonly model: QuizModel;
      readonly isAdmin: boolean;
      readonly teamMode: QuizTeamMode;
    }
  | { readonly _tag: "Signal"; readonly model: SignalModel; readonly isHost: boolean };

export interface PreviewScreen {
  readonly id: string;
  readonly title: string;
  readonly mode: "Who Am I" | "Quiz" | "Signal";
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
  body: { _tag: "WhoAmI", status, model, isAdmin },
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
  body: {
    _tag: "Quiz",
    status,
    model,
    isAdmin: options.isAdmin ?? true,
    teamMode: options.teamMode ?? "ffa",
  },
});

const signalScreen = (
  id: string,
  title: string,
  model: SignalModel,
  isHost = true,
): PreviewScreen => ({
  id,
  title,
  mode: "Signal",
  signal: "live",
  body: { _tag: "Signal", model, isHost },
});

export const PREVIEW_SCREENS: ReadonlyArray<PreviewScreen> = [
  {
    id: "loading",
    title: "Room loading",
    mode: "Who Am I",
    signal: "syncing",
    body: { _tag: "Loading" },
  },
  {
    id: "load-error",
    title: "Room failed to load",
    mode: "Who Am I",
    signal: "offline",
    body: { _tag: "LoadError" },
  },
  {
    id: "lobby-host",
    title: "Lobby, host",
    mode: "Who Am I",
    signal: "live",
    body: { _tag: "Lobby", isAdmin: true, isStarting: false },
  },
  {
    id: "lobby-guest",
    title: "Lobby, guest",
    mode: "Who Am I",
    signal: "reconnecting",
    body: { _tag: "Lobby", isAdmin: false, isStarting: false },
  },
  whoAmIScreen("whoami-writing", "Who Am I: write a role", "planning", whoAmI.whoAmIWriting),
  whoAmIScreen("whoami-written", "Who Am I: waiting for roles", "planning", whoAmI.whoAmIWritten),
  whoAmIScreen("whoami-my-turn", "Who Am I: your turn", "playing", whoAmI.whoAmIMyTurn),
  whoAmIScreen("whoami-their-turn", "Who Am I: their turn", "playing", whoAmI.whoAmITheirTurn),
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
  signalScreen("signal-setup-host", "Signal: host picks a deck", signal.signalSetup),
  signalScreen("signal-setup-guest", "Signal: guest waits", signal.signalSetup, false),
  signalScreen("signal-sending", "Signal: you send clues", signal.signalSender),
  signalScreen("signal-waiting", "Signal: waiting for clues", signal.signalWaitingForClues),
  signalScreen("signal-guessing", "Signal: clues revealing", signal.signalGuessing),
  signalScreen("signal-round-over", "Signal: round over", signal.signalRoundOver),
  signalScreen("signal-finished", "Signal: final standings", signal.signalFinished),
];

export const previewScreenById = (id: string): PreviewScreen | undefined =>
  PREVIEW_SCREENS.find((screen) => screen.id === id);
