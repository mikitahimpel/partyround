import { Schema } from "effect";
import type { GameDefinition } from "../game-definition";
import { Seat } from "../seat";
import { ReviewIndex, type RoomState } from "./room-state";

const Seats = Schema.Array(Seat);

export const makeRoomViewSchema = <S extends Schema.Top>(game: S) =>
  Schema.TaggedUnion({
    Lobby: { seats: Seats },
    Starting: { seats: Seats, startsAt: Schema.Number },
    Playing: { seats: Seats, game },
    Finished: { seats: Seats, game, review: Schema.optional(ReviewIndex) },
  });

const projectRoom = <Game, View>(
  state: RoomState<Game>,
  projectGame: (game: Game) => View,
): RoomState<View> => {
  if (state._tag === "Lobby" || state._tag === "Starting") return state;
  return { ...state, game: projectGame(state.game) };
};

export const projectRoomForPlayer = <Game, PlayerView>(
  definition: GameDefinition<string, unknown, Game, unknown, unknown, PlayerView, unknown>,
  state: RoomState<Game>,
  playerId: string,
): RoomState<PlayerView> => projectRoom(state, (game) => definition.projectPlayer(game, playerId));

export type DisplayProjection<Game, DisplayView> = Pick<
  GameDefinition<string, never, Game, never, never, never, DisplayView>,
  "projectDisplay"
>;

export const projectRoomForDisplay = <Game, DisplayView>(
  definition: DisplayProjection<Game, DisplayView>,
  state: RoomState<Game>,
): RoomState<DisplayView> => projectRoom(state, definition.projectDisplay);
