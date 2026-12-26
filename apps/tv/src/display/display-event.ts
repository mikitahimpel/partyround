import { Schema } from "effect";

import { GameView } from "../games/game-view.ts";
import { Room, Round, Seat, Standing } from "./display-model.ts";

export const DisplayEvent = Schema.TaggedUnion({
  PairingOffered: { code: Schema.String, pairUrl: Schema.String, expiresAt: Schema.Number },
  PairingExpired: {},
  Paired: { room: Room, seats: Schema.Array(Seat) },
  Unpaired: {},
  PlayerJoined: { seat: Seat },
  PlayerLeft: { playerId: Schema.String },
  RoundStarted: { round: Round, view: GameView },
  RoundProgressed: { view: GameView },
  RoundRevealed: { view: GameView, standings: Schema.Array(Standing) },
  StandingsShown: { standings: Schema.Array(Standing) },
  GameFinished: { standings: Schema.Array(Standing) },
  ReturnedToLobby: {},
});

export type DisplayEvent = typeof DisplayEvent.Type;
