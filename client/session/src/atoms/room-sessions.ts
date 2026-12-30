import type { GameModeId } from "@partyround/schema";
import { BoardClient } from "@partyround/game-board";
import { QuizClient } from "@partyround/game-quiz";
import { SignalClient } from "@partyround/game-signal";
import { WhoAmIClient } from "@partyround/game-who-am-i";
import { makeRoomSessionAtoms } from "./room-session-atoms";

export const whoAmISession = makeRoomSessionAtoms(WhoAmIClient);
export const quizSession = makeRoomSessionAtoms(QuizClient);
export const signalSession = makeRoomSessionAtoms(SignalClient);
export const boardSession = makeRoomSessionAtoms(BoardClient);

export const roomSessions = {
  "who-am-i": whoAmISession,
  quiz: quizSession,
  signal: signalSession,
  board: boardSession,
} as const satisfies Record<GameModeId, unknown>;

export const connectionFor = (mode: GameModeId) => roomSessions[mode].connection;

export const switchedFor = (mode: GameModeId) => roomSessions[mode].switched;

export const phaseFor = (mode: GameModeId) => roomSessions[mode].phase;

export const loadedPackFor = (mode: GameModeId) => roomSessions[mode].loadedPack;
