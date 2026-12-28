import { Schema } from "effect";
import { Seat } from "../seat";

const Seats = Schema.Array(Seat);

export const makeRoomStateSchema = <S extends Schema.Top>(game: S) =>
  Schema.TaggedUnion({
    Lobby: { seats: Seats },
    Starting: { seats: Seats, startsAt: Schema.Number },
    Playing: { seats: Seats, game },
    Finished: { seats: Seats, game },
  });

export type RoomState<Game> =
  | { readonly _tag: "Lobby"; readonly seats: ReadonlyArray<Seat> }
  | { readonly _tag: "Starting"; readonly seats: ReadonlyArray<Seat>; readonly startsAt: number }
  | { readonly _tag: "Playing"; readonly seats: ReadonlyArray<Seat>; readonly game: Game }
  | { readonly _tag: "Finished"; readonly seats: ReadonlyArray<Seat>; readonly game: Game };

export type RoomPhase = RoomState<unknown>["_tag"];

export const emptyRoom = <Game>(): RoomState<Game> => ({ _tag: "Lobby", seats: [] });

export const withSeats = <Game>(
  state: RoomState<Game>,
  seats: ReadonlyArray<Seat>,
): RoomState<Game> => ({ ...state, seats });
