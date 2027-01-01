import { Result } from "effect";
import type { GameDefinition, Intent, Step } from "../game-definition";
import { reject } from "../rejection";
import { findSeat, isHost, onlineSeats, type Actor } from "../seat";
import { mapTimerInput } from "../timer";
import type { RoomInput } from "./room-input";
import type { RoomState } from "./room-state";
import type { RoomContext, RoomStep, RoomTransition } from "./room-step";

// A player acts from their seat at the table. The host also steers from a TV linked to them,
// so their phone may be asleep in a pocket while they do.
const mayAct = <Game>(state: RoomState<Game>, actor: Actor) => {
  if (actor._tag !== "Player" || isHost(actor)) return true;
  return findSeat(state.seats, actor.playerId)?.presence === "online";
};

const liftStep = <Game, Action, Event>(
  state: Extract<RoomState<Game>, { _tag: "Playing" }>,
  gameStep: Step<Game, Event, Action>,
): RoomStep<Game, Action, Event> => ({
  state: { ...state, game: gameStep.state },
  events: gameStep.events.map((event) => ({ _tag: "Game", event })),
  timers: gameStep.timers.map((command) =>
    mapTimerInput(command, (action): RoomInput<Action> => ({
      _tag: "Play",
      actor: { _tag: "Timer" },
      action,
    })),
  ),
  ...(gameStep.requests === undefined ? {} : { requests: gameStep.requests }),
});

export const play = <Config, Game, Action, Event>(
  definition: GameDefinition<string, Config, Game, Action, Event, unknown, unknown>,
  state: RoomState<Game>,
  intent: Intent<Action>,
  context: RoomContext<Config>,
): RoomTransition<Game, Action, Event> => {
  if (state._tag !== "Playing") return reject("WrongPhase", "No game is being played");
  if (!mayAct(state, intent.actor)) return reject("NotSeated", "Player is not connected");
  const gameContext = {
    now: context.now,
    seed: context.seed,
    players: onlineSeats(state.seats).map((seat) => seat.playerId),
  };
  return definition
    .transition(state.game, intent, gameContext)
    .pipe(Result.map((gameStep) => liftStep(state, gameStep)));
};
