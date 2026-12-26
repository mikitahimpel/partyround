import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import {
  Game,
  Player,
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizTeam,
  Role,
} from "@partyround/schema";
import { ApiErrors } from "./errors";
import { RoomCodeParams } from "./rooms-api";

export const RoomState = Schema.Struct({
  game: Schema.NullOr(Game),
  players: Schema.Array(Player),
  roles: Schema.Array(Role),
  questions: Schema.Array(PublicQuizQuestion),
  answers: Schema.Array(PublicQuizAnswer),
  teams: Schema.Array(QuizTeam),
});
export type RoomState = typeof RoomState.Type;

export const GamesApi = HttpApiGroup.make("games").add(
  HttpApiEndpoint.get("state", "/rooms/:code/state", {
    params: RoomCodeParams,
    success: RoomState,
    error: ApiErrors,
  }),
);
