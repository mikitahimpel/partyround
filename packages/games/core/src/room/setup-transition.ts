import { Result } from "effect";
import type { GameDefinition } from "../game-definition";
import { reject } from "../rejection";
import type { Actor } from "../seat";
import { play } from "./play-transition";
import type { RoomState } from "./room-state";
import type { RoomContext, RoomStep, RoomTransition } from "./room-step";

export const hostActorOf = <Game>(state: RoomState<Game>): Actor | undefined => {
  const host = state.seats.find((seat) => seat.role === "host");
  return host === undefined ? undefined : { _tag: "Player", playerId: host.playerId, role: "host" };
};

const chain = <Game, Action, Event>(
  done: RoomStep<Game, Action, Event>,
  next: RoomStep<Game, Action, Event>,
): RoomStep<Game, Action, Event> => ({
  state: next.state,
  events: [...done.events, ...next.events],
  timers: [...done.timers, ...next.timers],
});

// A prepared pack is applied as if the host had set the game up by hand, so it goes through the
// game's own `transition` and is refused exactly where a manual setup would be.
export const applySetup = <Config, Game, Action, Event>(
  definition: GameDefinition<string, Config, Game, Action, Event, unknown, unknown>,
  state: RoomState<Game>,
  actions: ReadonlyArray<Action>,
  context: RoomContext<Config>,
): RoomTransition<Game, Action, Event> => {
  const actor = hostActorOf(state);
  if (actor === undefined) return reject("NotHost", "The host has not joined the room");
  let done: RoomStep<Game, Action, Event> = { state, events: [], timers: [] };
  for (const action of actions) {
    const result = play(definition, done.state, { actor, action }, context);
    if (Result.isFailure(result)) return result;
    done = chain(done, result.success);
  }
  return Result.succeed(done);
};
