import { QuizClient } from "@partyround/game-quiz";
import { WhoAmIClient } from "@partyround/game-who-am-i";
import { makeRoomSessionAtoms } from "./room-session-atoms";

export const whoAmISession = makeRoomSessionAtoms(WhoAmIClient);
export const quizSession = makeRoomSessionAtoms(QuizClient);
