import { Result } from "effect";
import type { Actor, GameContext } from "@partyround/game-core";
import { WhoAmI } from "./definition";
import type { WhoAmIAction, WhoAmIState } from "./schema";

export const PLAYERS = ["ana", "ben", "cleo"] as const;
export const HOST = "ana";

export const context = (overrides: Partial<GameContext> = {}): GameContext => ({
  now: 1_000,
  seed: 42,
  players: PLAYERS,
  ...overrides,
});

export const actor = (playerId: string): Actor => ({
  _tag: "Player",
  playerId,
  role: playerId === HOST ? "host" : "guest",
});

export const apply = (state: WhoAmIState, playerId: string, action: WhoAmIAction) =>
  WhoAmI.transition(state, { actor: actor(playerId), action }, context());

export const applyOk = (state: WhoAmIState, playerId: string, action: WhoAmIAction) =>
  Result.getOrThrow(apply(state, playerId, action)).state;

export const rejectionOf = (state: WhoAmIState, playerId: string, action: WhoAmIAction) => {
  const result = apply(state, playerId, action);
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
