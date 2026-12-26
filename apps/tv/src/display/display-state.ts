import { Schema } from "effect";

import { GameView } from "../games/game-view.ts";
import { Round, Session, Standing } from "./display-model.ts";

export const DisplayState = Schema.TaggedUnion({
  AwaitingCode: {},
  Pairing: { code: Schema.String, pairUrl: Schema.String, expiresAt: Schema.Number },
  PairingExpired: {},
  Lobby: { session: Session },
  Playing: { session: Session, round: Round, view: GameView },
  Reveal: {
    session: Session,
    round: Round,
    view: GameView,
    standings: Schema.Array(Standing),
  },
  Scoreboard: { session: Session, round: Round, standings: Schema.Array(Standing) },
  Podium: { session: Session, standings: Schema.Array(Standing) },
  Disconnected: {},
});

export type DisplayState = typeof DisplayState.Type;

export const initialDisplayState: DisplayState = DisplayState.cases.AwaitingCode.make({});

export const isInRoom = DisplayState.isAnyOf([
  "Lobby",
  "Playing",
  "Reveal",
  "Scoreboard",
  "Podium",
]);
