// A wildcard module declaration only works from a script file, which no import can reach;
// the game packages compile this file without tv-ui's own `src` in their program.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./assets.d.ts" />
import type { ImageSourcePropType } from "react-native";

import gameRoomHero from "../../assets/props/game-room-hero.webp";
import hostPassStage from "../../assets/props/host-pass-stage-cutout.webp";
import inviteCodeTile from "../../assets/props/invite-code-tile.webp";
import runRound from "../../assets/props/landing-how-run-round.webp";
import lobbyInviteStage from "../../assets/props/lobby-invite-stage.webp";
import mysteryRoleToken from "../../assets/props/mystery-role-token.webp";
import playerNameToken from "../../assets/props/player-name-token.webp";
import questionCardStack from "../../assets/props/question-card-stack.webp";
import quizPodiumStage from "../../assets/props/quiz-podium-stage-cutout.webp";
import timerPuck from "../../assets/props/timer-puck.webp";
import whoAmIStage from "../../assets/props/who-am-i-stage-cutout.webp";
import type { PropName } from "@partyround/display-model";

/** Every prop image, bundled once here so screens never import an asset path themselves. */
export const propImages: Readonly<Record<PropName, ImageSourcePropType>> = {
  "game-room-hero": gameRoomHero,
  "question-card-stack": questionCardStack,
  "timer-puck": timerPuck,
  "quiz-podium-stage-cutout": quizPodiumStage,
  "player-name-token": playerNameToken,
  "mystery-role-token": mysteryRoleToken,
  "who-am-i-stage-cutout": whoAmIStage,
  "invite-code-tile": inviteCodeTile,
  "lobby-invite-stage": lobbyInviteStage,
  "host-pass-stage-cutout": hostPassStage,
  "landing-how-run-round": runRound,
};
