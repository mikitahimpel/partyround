import { Match } from "effect";
import type { GameDefinition } from "../game-definition";
import { Actor, findSeat } from "../seat";
import { RoomInput } from "./room-input";
import type { RoomState } from "./room-state";
import type { RoomContext, RoomTransition } from "./room-step";
import { play } from "./play-transition";
import { join, leave, markReady, markWaiting } from "./seat-transitions";
import { beginGame, finish, resume, review, start } from "./start-transitions";

const actorFor = <Game>(state: RoomState<Game>, playerId: string): Actor =>
  Actor.cases.Player.make({
    playerId,
    role: findSeat(state.seats, playerId)?.role ?? "guest",
  });

export const transitionRoom = <Config, Game, Action, Event>(
  definition: GameDefinition<string, Config, Game, Action, Event, unknown, unknown>,
  state: RoomState<Game>,
  input: RoomInput<Action>,
  context: RoomContext<Config>,
): RoomTransition<Game, Action, Event> =>
  Match.valueTags(input, {
    Join: (request) => join<Game, Action, Event>(state, request),
    Leave: ({ playerId }) => leave<Game, Action, Event>(state, playerId, definition),
    Ready: ({ playerId }) => markReady<Game, Action, Event>(state, playerId),
    Unready: ({ playerId }) => markWaiting<Game, Action, Event>(state, playerId),
    Start: ({ playerId }) => start<Game, Action, Event>(state, playerId, definition, context.now),
    End: ({ playerId }) => finish<Game, Action, Event>(state, playerId),
    Resume: ({ playerId }) => resume<Game, Action, Event>(state, playerId),
    Review: ({ playerId, index }) => review<Game, Action, Event>(state, playerId, index),
    Countdown: () => beginGame(definition, state, context),
    Play: ({ actor, action }) => play(definition, state, { actor, action }, context),
  });

export const playerInput = <Game, Action>(
  state: RoomState<Game>,
  playerId: string,
  action: Action,
): RoomInput<Action> => RoomInput.Play({ actor: actorFor(state, playerId), action });
