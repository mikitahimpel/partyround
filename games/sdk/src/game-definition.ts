import { Result, type Schema } from "effect";
import type { Rejected } from "./rejection";
import type { JudgeRequest, JudgeVerdict } from "./judge-request";
import type { Actor, HostRole, PlayerId } from "./seat";
import type { TimerCommand } from "./timer";

export interface GameContext {
  readonly now: number;
  readonly seed: number;
  readonly players: ReadonlyArray<PlayerId>;
}

export interface Intent<Action> {
  readonly actor: Actor;
  readonly action: Action;
}

export interface Step<State, Event, Action> {
  readonly state: State;
  readonly events: ReadonlyArray<Event>;
  readonly timers: ReadonlyArray<TimerCommand<Action>>;
  /** Typed answers for the server's AI judge; a game that judges nothing leaves it out. */
  readonly requests?: ReadonlyArray<JudgeRequest>;
}

export type Transition<State, Event, Action> = Result.Result<Step<State, Event, Action>, Rejected>;

export interface GameSchemas<Config, State, Action, Event, PlayerView, DisplayView> {
  readonly config: Schema.Codec<Config, unknown>;
  readonly state: Schema.Codec<State, unknown>;
  readonly action: Schema.Codec<Action, unknown>;
  readonly event: Schema.Codec<Event, unknown>;
  readonly playerView: Schema.Codec<PlayerView, unknown>;
  readonly displayView: Schema.Codec<DisplayView, unknown>;
}

export interface GameDefinition<
  Id extends string,
  Config,
  State,
  Action,
  Event,
  PlayerView,
  DisplayView,
> {
  readonly id: Id;
  /** Players needed to start, not counting a host who only presents. */
  readonly minPlayers: number;
  readonly host: HostRole;
  readonly schemas: GameSchemas<Config, State, Action, Event, PlayerView, DisplayView>;
  readonly initial: (config: Config, context: GameContext) => State;
  readonly transition: (
    state: State,
    intent: Intent<Action>,
    context: GameContext,
  ) => Transition<State, Event, Action>;
  readonly projectPlayer: (state: State, playerId: PlayerId) => PlayerView;
  readonly projectDisplay: (state: State) => DisplayView;
  /** The game's action for the AI judge's verdict on one of its `Step.requests`. */
  readonly judged?: (id: string, verdict: JudgeVerdict) => Action;
}

// `any` is the existential here: a registry holds games whose types differ per entry.
export type AnyGameDefinition = GameDefinition<string, any, any, any, any, any, any>;

export type GameState<G> =
  G extends GameDefinition<any, any, infer S, any, any, any, any> ? S : never;
export type GameAction<G> =
  G extends GameDefinition<any, any, any, infer A, any, any, any> ? A : never;
export type GameEvent<G> =
  G extends GameDefinition<any, any, any, any, infer E, any, any> ? E : never;
export type GamePlayerView<G> =
  G extends GameDefinition<any, any, any, any, any, infer V, any> ? V : never;

export const defineGame = <
  const Id extends string,
  Config,
  State,
  Action,
  Event,
  PlayerView,
  DisplayView,
>(definition: {
  readonly id: Id;
  /** Players needed to start, not counting a host who only presents. */
  readonly minPlayers: number;
  readonly host: HostRole;
  readonly schemas: GameSchemas<Config, State, Action, Event, PlayerView, DisplayView>;
  readonly initial: (config: NoInfer<Config>, context: GameContext) => NoInfer<State>;
  readonly transition: (
    state: NoInfer<State>,
    intent: Intent<NoInfer<Action>>,
    context: GameContext,
  ) => Transition<NoInfer<State>, NoInfer<Event>, NoInfer<Action>>;
  readonly projectPlayer: (state: NoInfer<State>, playerId: PlayerId) => NoInfer<PlayerView>;
  readonly projectDisplay: (state: NoInfer<State>) => NoInfer<DisplayView>;
  readonly judged?: (id: string, verdict: JudgeVerdict) => NoInfer<Action>;
}): GameDefinition<Id, Config, State, Action, Event, PlayerView, DisplayView> => definition;

export const step = <State, Event, Action>(
  state: State,
  events: ReadonlyArray<Event> = [],
  timers: ReadonlyArray<TimerCommand<Action>> = [],
): Transition<State, Event, Action> => Result.succeed({ state, events, timers });

/** A step that also asks the server's AI judge about typed answers. */
export const stepWithRequests = <State, Event, Action>(
  state: State,
  events: ReadonlyArray<Event>,
  timers: ReadonlyArray<TimerCommand<Action>>,
  requests: ReadonlyArray<JudgeRequest>,
): Transition<State, Event, Action> => Result.succeed({ state, events, timers, requests });
