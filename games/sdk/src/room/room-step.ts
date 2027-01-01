import { Result } from "effect";
import type { JudgeRequest } from "../judge-request";
import type { Rejected } from "../rejection";
import type { TimerCommand } from "../timer";
import type { RoomEvent } from "./room-event";
import type { RoomInput } from "./room-input";
import type { RoomState } from "./room-state";

export interface RoomStep<Game, Action, Event> {
  readonly state: RoomState<Game>;
  readonly events: ReadonlyArray<RoomEvent<Event>>;
  readonly timers: ReadonlyArray<TimerCommand<RoomInput<Action>>>;
  /** The game's typed answers for the server's AI judge. */
  readonly requests?: ReadonlyArray<JudgeRequest>;
}

export type RoomTransition<Game, Action, Event> = Result.Result<
  RoomStep<Game, Action, Event>,
  Rejected
>;

export const roomStep = <Game, Action, Event>(
  state: RoomState<Game>,
  events: ReadonlyArray<RoomEvent<Event>> = [],
  timers: ReadonlyArray<TimerCommand<RoomInput<Action>>> = [],
): RoomTransition<Game, Action, Event> => Result.succeed({ state, events, timers });

export interface RoomContext<Config> {
  readonly now: number;
  readonly seed: number;
  readonly config: Config;
}
