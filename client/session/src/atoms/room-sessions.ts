import type { GameModeId } from "@partyround/schema";
import { QuizClient } from "@partyround/game-quiz";
import { SignalClient } from "@partyround/game-signal";
import { WhoAmIClient } from "@partyround/game-who-am-i";
import type { AnyGameDefinition } from "@partyround/game-sdk";
import { makeRoomSessionAtoms, type RoomSessionAtoms } from "./room-session-atoms";

export const whoAmISession = makeRoomSessionAtoms(WhoAmIClient);
export const quizSession = makeRoomSessionAtoms(QuizClient);
export const signalSession = makeRoomSessionAtoms(SignalClient);

export const roomSessions = {
  "who-am-i": whoAmISession,
  quiz: quizSession,
  signal: signalSession,
} as const satisfies Record<GameModeId, unknown>;

export const connectionFor = (mode: GameModeId) => roomSessions[mode].connection;

export const switchedFor = (mode: GameModeId) => roomSessions[mode].switched;

/**
 * A room's session whatever its game, for screens that steer any game the same way (the host's
 * bar). The game's codec checks every action on the server, so the action type is erased here.
 */
export const anyRoomSession = (mode: GameModeId): RoomSessionAtoms<AnyGameDefinition, unknown> =>
  roomSessions[mode] as unknown as RoomSessionAtoms<AnyGameDefinition, unknown>;
