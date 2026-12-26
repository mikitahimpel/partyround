import { Option, Result, Schema } from "effect";
import { GameModeId } from "./game-state";

export const MIN_NIGHT_GAMES = 1;
export const MAX_NIGHT_GAMES = 12;

export const PlannedGame = Schema.Struct({
  gameId: GameModeId,
  packId: Schema.String,
  packTitle: Schema.String,
});
export type PlannedGame = typeof PlannedGame.Type;

export const NightPlan = Schema.Struct({
  gameNightId: Schema.String,
  title: Schema.String,
  games: Schema.Array(PlannedGame).check(Schema.isBetweenLength(MIN_NIGHT_GAMES, MAX_NIGHT_GAMES)),
});
export type NightPlan = typeof NightPlan.Type;

// Where a room is in its game night; a room opened by hand has no plan.
export const RoomPlan = Schema.TaggedUnion({
  NoPlan: {},
  Playing: { night: NightPlan, index: Schema.Int },
  Finished: { night: NightPlan },
});
export type RoomPlan = typeof RoomPlan.Type;

export const PlanEvent = Schema.TaggedUnion({
  Begin: { night: NightPlan },
  Advance: {},
});
export type PlanEvent = typeof PlanEvent.Type;

export const PlanRejection = Schema.Literals(["NoPlan", "AlreadyPlanned", "NightOver"]);
export type PlanRejection = typeof PlanRejection.Type;

export class PlanRejected extends Schema.TaggedError<PlanRejected>()("PlanRejected", {
  reason: PlanRejection,
  message: Schema.String,
}) {}

export const noPlan: RoomPlan = RoomPlan.cases.NoPlan.make({});

const rejectPlan = (reason: PlanRejection, message: string) =>
  Result.fail(new PlanRejected({ reason, message }));

const begin = (state: RoomPlan, night: NightPlan): Result.Result<RoomPlan, PlanRejected> =>
  state._tag === "NoPlan"
    ? Result.succeed(RoomPlan.cases.Playing.make({ night, index: 0 }))
    : rejectPlan("AlreadyPlanned", "This room already follows a game night");

const advanceFrom = (night: NightPlan, index: number): RoomPlan => {
  const next = index + 1;
  if (next < night.games.length) return RoomPlan.cases.Playing.make({ night, index: next });
  return RoomPlan.cases.Finished.make({ night });
};

const advance = (state: RoomPlan): Result.Result<RoomPlan, PlanRejected> =>
  RoomPlan.match(state, {
    NoPlan: () => rejectPlan("NoPlan", "This room has no game night"),
    Playing: ({ night, index }) => Result.succeed(advanceFrom(night, index)),
    Finished: () => rejectPlan("NightOver", "The game night is over"),
  });

export const transitionPlan = (
  state: RoomPlan,
  event: PlanEvent,
): Result.Result<RoomPlan, PlanRejected> =>
  PlanEvent.match(event, {
    Begin: ({ night }) => begin(state, night),
    Advance: () => advance(state),
  });

export const currentGame = (state: RoomPlan): Option.Option<PlannedGame> =>
  state._tag === "Playing" ? Option.fromNullishOr(state.night.games[state.index]) : Option.none();

export const upcomingGame = (state: RoomPlan): Option.Option<PlannedGame> =>
  state._tag === "Playing"
    ? Option.fromNullishOr(state.night.games[state.index + 1])
    : Option.none();

export interface PlanProgress {
  readonly title: string;
  readonly position: number;
  readonly total: number;
}

// "Game 2 of 4": positions count from one, and a finished night reads as its last game.
export const planProgress = (state: RoomPlan | undefined): Option.Option<PlanProgress> => {
  if (state === undefined || state._tag === "NoPlan") return Option.none();
  const total = state.night.games.length;
  const position = state._tag === "Playing" ? state.index + 1 : total;
  return Option.some({ title: state.night.title, position, total });
};
