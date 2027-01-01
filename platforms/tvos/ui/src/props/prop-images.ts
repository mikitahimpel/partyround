// A wildcard module declaration only works from a script file, which no import can reach;
// the game packages compile this file without tv-ui's own `src` in their program.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./assets.d.ts" />
import type { ImageSourcePropType } from "react-native";

import boardStage from "@partyround/display-model/assets/props/board-stage.webp";
import buzzerTiles from "@partyround/display-model/assets/props/buzzer-tiles.webp";
import bidPaddle from "@partyround/display-model/assets/props/bid-paddle.webp";
import foreheadCard from "@partyround/display-model/assets/props/forehead-card.webp";
import phoneTv from "@partyround/display-model/assets/props/phone-tv.webp";
import keypadDoor from "@partyround/display-model/assets/props/keypad-door.webp";
import scoredCard from "@partyround/display-model/assets/props/scored-card.webp";
import gameRoomHero from "@partyround/display-model/assets/props/game-room-hero.webp";
import hostPassStage from "@partyround/display-model/assets/props/host-pass-stage-cutout.webp";
import inviteCodeTile from "@partyround/display-model/assets/props/invite-code-tile.webp";
import runRound from "@partyround/display-model/assets/props/landing-how-run-round.webp";
import lobbyInviteStage from "@partyround/display-model/assets/props/lobby-invite-stage.webp";
import mysteryRoleToken from "@partyround/display-model/assets/props/mystery-role-token.webp";
import playerNameToken from "@partyround/display-model/assets/props/player-name-token.webp";
import questionCardStack from "@partyround/display-model/assets/props/question-card-stack.webp";
import quizPodiumStage from "@partyround/display-model/assets/props/quiz-podium-stage-cutout.webp";
import timerPuck from "@partyround/display-model/assets/props/timer-puck.webp";
import whoAmIStage from "@partyround/display-model/assets/props/who-am-i-stage-cutout.webp";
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
  "board-stage": boardStage,
  "buzzer-tiles": buzzerTiles,
  "bid-paddle": bidPaddle,
  "forehead-card": foreheadCard,
  "phone-tv": phoneTv,
  "keypad-door": keypadDoor,
  "scored-card": scoredCard,
};
