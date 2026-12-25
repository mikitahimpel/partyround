import { Schema } from "effect";
import { Role } from "@partyround/schema";
import type { Card, WhoAmIState } from "./schema";

const Roles = Schema.Array(Role);

export const WhoAmIView = Schema.TaggedUnion({
  Writing: { round: Schema.Number, roles: Roles },
  Guessing: { round: Schema.Number, roles: Roles, turn: Schema.Number },
  RoundOver: { round: Schema.Number, roles: Roles },
});
export type WhoAmIView = typeof WhoAmIView.Type;

type CardVisibility = (card: Card) => boolean;

const secretName = (card: Card) => (card.secret._tag === "Blank" ? null : card.secret.name);

const toRole = (round: number, card: Card, visible: boolean): Role => ({
  createdBy: card.author,
  createdTo: card.holder,
  name: visible ? secretName(card) : null,
  position: card.position,
  round,
  isGuessed: card.secret._tag === "Guessed",
});

const project = (state: WhoAmIState, isVisible: CardVisibility): WhoAmIView => {
  const everyCardVisible = state._tag === "RoundOver";
  const roles = state.cards.map((card) =>
    toRole(state.round, card, everyCardVisible || isVisible(card)),
  );
  return { ...state, roles };
};

export const projectPlayer = (state: WhoAmIState, playerId: string): WhoAmIView =>
  project(state, (card) => card.holder !== playerId || card.secret._tag === "Guessed");

// The TV is watched by every player, so it shows only names that were already guessed.
export const projectDisplay = (state: WhoAmIState): WhoAmIView =>
  project(state, (card) => card.secret._tag === "Guessed");
