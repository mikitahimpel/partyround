import { Arbitrary, Equal, Result, Schema } from "effect";
import { describe, it } from "vitest";
import type { Actor } from "@partyround/game-core";
import { assertProperty } from "@partyround/game-core/testing";
import { Signal } from "./definition";
import { CLUES_PER_ROUND } from "./rules";
import { SignalAction } from "./schema/action";
import { SignalState } from "./schema/state";
import { actor, choosing, CLOCK, context, HOST, PICKS, PLAYERS } from "./fixtures.test-support";
import { totalRounds } from "./machine/deal";
import { SignalView } from "./view/view-schema";

const MAX_SCRIPT_LENGTH = 60;
const RUNS = 100;

const { cases } = SignalAction;
// Random decks are left out: a decoded deck is checked by its own tests, and generating
// sixteen distinct words per sample would dominate the run.
const RandomAction = Schema.Union([
  cases.SetCycles,
  cases.Begin,
  cases.SendClues,
  cases.Lock,
  cases.NextRound,
  cases.PlayAgain,
  cases.SendTimedOut,
  cases.ClueTimedOut,
]);

const Player = Schema.Literals(PLAYERS);
const Command = Schema.Union([
  Schema.TaggedStruct("Random", { player: Player, action: RandomAction }),
  Schema.TaggedStruct("Helpful", {
    player: Player,
    candidateIndex: cases.Lock.fields.candidateIndex,
  }),
  Schema.TaggedStruct("Tick", {}),
]);
type Command = typeof Command.Type;

interface Move {
  readonly actor: Actor;
  readonly action: SignalAction;
}

const helpfulMove = (state: SignalState, player: string, candidateIndex: number): Move =>
  SignalState.match(state, {
    Choosing: (): Move => ({ actor: actor(HOST), action: { _tag: "Begin" } }),
    Sending: (sending): Move => ({
      actor: actor(sending.round.senderId),
      action: { _tag: "SendClues", picks: PICKS },
    }),
    Revealing: (): Move => ({ actor: actor(player), action: { _tag: "Lock", candidateIndex } }),
    RoundOver: (): Move => ({ actor: actor(HOST), action: { _tag: "NextRound" } }),
    GameOver: (): Move => ({ actor: actor(HOST), action: { _tag: "PlayAgain" } }),
  });

const tickMove = (state: SignalState): Move | undefined => {
  if (state._tag === "Sending") {
    return { actor: CLOCK, action: { _tag: "SendTimedOut", round: state.round.number } };
  }
  if (state._tag !== "Revealing") return undefined;
  const action = { _tag: "ClueTimedOut", round: state.round.number, shown: state.shown } as const;
  return { actor: CLOCK, action };
};

const moveFor = (state: SignalState, command: Command): Move | undefined => {
  if (command._tag === "Tick") return tickMove(state);
  if (command._tag === "Helpful") return helpfulMove(state, command.player, command.candidateIndex);
  return { actor: actor(command.player), action: command.action };
};

const roundTrips = (state: SignalState) => {
  const encoded = Schema.encodeSync(SignalState)(state);
  return Equal.equals(Schema.decodeUnknownSync(SignalState)(encoded), state);
};

const viewsEncode = (state: SignalState) =>
  [Signal.projectDisplay(state), ...PLAYERS.map((player) => Signal.projectPlayer(state, player))]
    .map((view) => Schema.encodeUnknownResult(SignalView)(view))
    .every(Result.isSuccess);

const isSecretPhase = (state: SignalState) =>
  state._tag === "Sending" || state._tag === "Revealing";

const keepsTargetSecret = (state: SignalState) => {
  if (!isSecretPhase(state)) return true;
  const senderId = state.round.senderId;
  const guessers = PLAYERS.filter((player) => player !== senderId);
  const views = [
    Signal.projectDisplay(state),
    ...guessers.map((player) => Signal.projectPlayer(state, player)),
  ];
  return views.every((view) => !JSON.stringify(view).includes("targetIndex"));
};

const locksAreFair = (state: SignalState) => {
  if (state._tag !== "Revealing" && state._tag !== "RoundOver") return true;
  const lockers = state.locks.map((lock) => lock.playerId);
  const unique = new Set(lockers).size === lockers.length;
  const seated = lockers.every((playerId) => state.table.order.includes(playerId));
  return unique && seated && !lockers.includes(state.round.senderId);
};

const roundInRange = (state: SignalState) => {
  if (state._tag === "Choosing" || state._tag === "GameOver") return true;
  const inRange = state.round.number <= totalRounds(state.table);
  const clues = state._tag === "Revealing" ? state.clues.length === CLUES_PER_ROUND : true;
  return inRange && clues;
};

const holdsInvariants = (state: SignalState) =>
  roundTrips(state) &&
  viewsEncode(state) &&
  keepsTargetSecret(state) &&
  locksAreFair(state) &&
  roundInRange(state);

const advance = (state: SignalState, command: Command) => {
  const move = moveFor(state, command);
  if (move === undefined) return state;
  const result = Signal.transition(state, move, context());
  return Result.isSuccess(result) ? result.success.state : state;
};

const runScript = (script: ReadonlyArray<Command>) => {
  let state = choosing();
  for (const command of script) {
    state = advance(state, command);
    if (!holdsInvariants(state)) return false;
  }
  return true;
};

describe("Signal properties", () => {
  it("keeps its invariants over any sequence of actions and timers", async () => {
    const scripts = Arbitrary.array(Arbitrary.schema(Command), { maxLength: MAX_SCRIPT_LENGTH });
    await assertProperty(scripts, runScript, { runs: RUNS });
  });
});
