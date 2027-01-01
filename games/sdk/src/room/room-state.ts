import { Data, Schema } from "effect";
import { Seat } from "../seat";

const Seats = Schema.Array(Seat);

/** The question the big screens show while the host steps through the game's review. */
export const ReviewIndex = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));

export const makeRoomStateSchema = <S extends Schema.Top>(game: S) =>
  Schema.TaggedUnion({
    Lobby: { seats: Seats },
    Starting: { seats: Seats, startsAt: Schema.Number },
    Playing: { seats: Seats, game },
    Finished: { seats: Seats, game, review: Schema.optional(ReviewIndex) },
  });

export type RoomState<Game> = Data.TaggedEnum<{
  Lobby: { readonly seats: ReadonlyArray<Seat> };
  Starting: { readonly seats: ReadonlyArray<Seat>; readonly startsAt: number };
  Playing: { readonly seats: ReadonlyArray<Seat>; readonly game: Game };
  Finished: {
    readonly seats: ReadonlyArray<Seat>;
    readonly game: Game;
    /** Set while the host steps through the played questions on the big screens. */
    readonly review?: number;
  };
}>;

interface RoomStateDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: RoomState<this["A"]>;
}

export const RoomState = Data.taggedEnum<RoomStateDefinition>();

export type RoomPhase = RoomState<unknown>["_tag"];

export const emptyRoom = <Game>(): RoomState<Game> => RoomState.Lobby({ seats: [] });

export const withSeats = <Game>(
  state: RoomState<Game>,
  seats: ReadonlyArray<Seat>,
): RoomState<Game> => ({ ...state, seats });
