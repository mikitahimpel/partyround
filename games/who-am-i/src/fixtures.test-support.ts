import { Result } from "effect";
import type { Actor, GameContext } from "@partyround/game-sdk";
import { WhoAmI } from "./definition";
import type { WhoAmIAction, WhoAmIState } from "./schema";

export const PLAYERS = ["ana", "ben", "cleo"] as const;
export const HOST = "ana";

export const NOW = 1_000;

export const context = (overrides: Partial<GameContext> = {}): GameContext => ({
  now: NOW,
  seed: 42,
  players: PLAYERS,
  ...overrides,
});

export const actor = (playerId: string): Actor => ({
  _tag: "Player",
  playerId,
  role: playerId === HOST ? "host" : "guest",
});

export const apply = (
  state: WhoAmIState,
  playerId: string,
  action: WhoAmIAction,
  overrides: Partial<GameContext> = {},
) => WhoAmI.transition(state, { actor: actor(playerId), action }, context(overrides));

export const applyOk = (
  state: WhoAmIState,
  playerId: string,
  action: WhoAmIAction,
  overrides: Partial<GameContext> = {},
) => Result.getOrThrow(apply(state, playerId, action, overrides)).state;

export const rejectionOf = (
  state: WhoAmIState,
  playerId: string,
  action: WhoAmIAction,
  overrides: Partial<GameContext> = {},
) => {
  const result = apply(state, playerId, action, overrides);
  return Result.isFailure(result) ? result.failure.reason : "Accepted";
};

export const roleNameFor = (author: string) => `Role by ${author}`;

export const writing = (): WhoAmIState => WhoAmI.initial({}, context());

export const guessing = (): WhoAmIState =>
  writing().cards.reduce(
    (state, card) =>
      applyOk(state, card.author, { _tag: "WriteRole", name: roleNameFor(card.author) }),
    writing(),
  );

const guessNext = (state: WhoAmIState): WhoAmIState => {
  if (state._tag !== "Guessing") return state;
  const card = state.cards.find((candidate) => candidate.position === state.turn);
  if (!card) throw new Error("No card for the current turn");
  return applyOk(state, card.holder, { _tag: "Guess", guess: roleNameFor(card.author) });
};

export const roundOver = (): WhoAmIState =>
  PLAYERS.reduce<WhoAmIState>((state) => guessNext(state), guessing());
