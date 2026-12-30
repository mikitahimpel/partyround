import { Schema } from "effect";
import {
  defineGame,
  step,
  type GameContext,
  type Intent,
  type Transition,
} from "../game-definition";
import { reject } from "../rejection";
import { schedule } from "../timer";

const CounterState = Schema.TaggedUnion({ Counting: { count: Schema.Number } });
const CounterAction = Schema.TaggedUnion({ Bump: {}, Fail: {} });
const CounterEvent = Schema.TaggedUnion({ Bumped: { count: Schema.Number } });

export const BUMP_TIMER_ID = "counter:bump";
export const BUMP_DELAY_MS = 10;

type CounterState = typeof CounterState.Type;
type CounterAction = typeof CounterAction.Type;
type CounterEvent = typeof CounterEvent.Type;

const bump = (
  state: CounterState,
  intent: Intent<CounterAction>,
  context: GameContext,
): Transition<CounterState, CounterEvent, CounterAction> => {
  if (intent.action._tag === "Fail") return reject("Invalid", "Counter refuses");
  const count = state.count + 1;
  return step(
    { ...state, count },
    [{ _tag: "Bumped", count }],
    [schedule(BUMP_TIMER_ID, context.now + BUMP_DELAY_MS, { _tag: "Bump" })],
  );
};

export const Counter = defineGame({
  id: "counter",
  minPlayers: 2,
  host: "plays",
  schemas: {
    config: Schema.Struct({}),
    state: CounterState,
    action: CounterAction,
    event: CounterEvent,
    playerView: CounterState,
    displayView: CounterState,
  },
  initial: (): CounterState => ({ _tag: "Counting", count: 0 }),
  transition: bump,
  projectPlayer: (state) => state,
  projectDisplay: (state) => state,
});
