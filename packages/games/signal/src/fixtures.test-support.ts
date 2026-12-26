import { Result } from "effect";
import type { Actor, GameContext } from "@partyround/game-core";
import { Signal } from "./definition";
import type { SignalAction } from "./schema/action";
import type { SignalState } from "./schema/state";

export const PLAYERS = ["ana", "ben", "cleo", "dan"] as const;
export const HOST = "ana";
export const NOW = 10_000;
export const SEED = 7;

export const context = (overrides: Partial<GameContext> = {}): GameContext => ({
  now: NOW,
  seed: SEED,
  players: PLAYERS,
  ...overrides,
});

export const actor = (playerId: string): Actor => ({
  _tag: "Player",
  playerId,
  role: playerId === HOST ? "host" : "guest",
});

export const CLOCK: Actor = { _tag: "Timer" };

export const applyAs = (
  state: SignalState,
  who: Actor,
  action: SignalAction,
  overrides: Partial<GameContext> = {},
) => Signal.transition(state, { actor: who, action }, context(overrides));

export const apply = (
  state: SignalState,
  playerId: string,
  action: SignalAction,
  overrides: Partial<GameContext> = {},
) => applyAs(state, actor(playerId), action, overrides);

export const applyOk = (state: SignalState, playerId: string, action: SignalAction) =>
  Result.getOrThrow(apply(state, playerId, action)).state;

export const tickOk = (state: SignalState, action: SignalAction) =>
  Result.getOrThrow(applyAs(state, CLOCK, action)).state;

export const outcomeOf = (result: ReturnType<typeof applyAs>) =>
  Result.isFailure(result) ? result.failure.reason : "Accepted";

export const expectPhase = <Tag extends SignalState["_tag"]>(state: SignalState, tag: Tag) => {
  if (state._tag !== tag) throw new Error(`expected ${tag}, got ${state._tag}`);
  return state as Extract<SignalState, { readonly _tag: Tag }>;
};

export const PICKS = [0, 1, 2] as const;

export const choosing = (): SignalState => Signal.initial({}, context());

export const sending = () => expectPhase(applyOk(choosing(), HOST, { _tag: "Begin" }), "Sending");

export const senderOf = (state: SignalState) => expectPhase(state, "Sending").round.senderId;

export const revealing = () => {
  const state = sending();
  const sent = applyOk(state, state.round.senderId, { _tag: "SendClues", picks: PICKS });
  return expectPhase(sent, "Revealing");
};

export const guessersOf = (state: { readonly round: { readonly senderId: string } }) =>
  PLAYERS.filter((player) => player !== state.round.senderId);

export const wrongIndex = (targetIndex: number) => (targetIndex + 1) % 6;

export const roundOver = () => {
  const state = revealing();
  const [first, second, third] = guessersOf(state);
  const target = state.round.targetIndex;
  const afterFirst = applyOk(state, first ?? "", { _tag: "Lock", candidateIndex: target });
  const afterSecond = applyOk(afterFirst, second ?? "", {
    _tag: "Lock",
    candidateIndex: wrongIndex(target),
  });
  const done = applyOk(afterSecond, third ?? "", { _tag: "Lock", candidateIndex: target });
  return expectPhase(done, "RoundOver");
};

const CLUE_STAGES = [1, 2, 3] as const;

export const clueTimeouts = (round: number): ReadonlyArray<SignalAction> =>
  CLUE_STAGES.map((shown) => ({ _tag: "ClueTimedOut", round, shown }));

const playRoundOut = (state: SignalState): SignalState => {
  const started = expectPhase(state, "Sending");
  const sent = applyOk(started, started.round.senderId, { _tag: "SendClues", picks: PICKS });
  return clueTimeouts(started.round.number).reduce(tickOk, sent);
};

export const gameOver = () => {
  let state: SignalState = sending();
  for (const _player of PLAYERS) {
    state = applyOk(playRoundOut(state), HOST, { _tag: "NextRound" });
  }
  return expectPhase(state, "GameOver");
};
