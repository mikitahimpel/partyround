import { Schema } from "effect";
import { ImageRef, PlayerId } from "@partyround/game-core";

const ROLE_NAME_MAX_LENGTH = 80;
// More names than seats is fine: the deal draws as many as there are cards.
const MAX_DEALT_ROLES = 200;

export const RoleName = Schema.Trim.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(ROLE_NAME_MAX_LENGTH),
);

// A card dealt from a pack may carry the role's portrait; a hand-written card never does.
export const CardSecret = Schema.TaggedUnion({
  Blank: {},
  Written: { name: Schema.String, image: Schema.optional(ImageRef) },
  Guessed: { name: Schema.String, image: Schema.optional(ImageRef) },
});
export type CardSecret = typeof CardSecret.Type;

export const Card = Schema.Struct({
  author: PlayerId,
  holder: PlayerId,
  position: Schema.Number,
  secret: CardSecret,
});
export type Card = typeof Card.Type;

const Cards = Schema.Array(Card);

export const WhoAmIState = Schema.TaggedUnion({
  Writing: { round: Schema.Number, cards: Cards },
  Guessing: { round: Schema.Number, cards: Cards, turn: Schema.Number },
  RoundOver: { round: Schema.Number, cards: Cards },
});
export type WhoAmIState = typeof WhoAmIState.Type;

export const DealtRole = Schema.Struct({ name: RoleName, image: Schema.optional(ImageRef) });
export type DealtRole = typeof DealtRole.Type;

export const WhoAmIAction = Schema.TaggedUnion({
  WriteRole: { name: RoleName },
  DealRoles: {
    roles: Schema.Array(DealtRole).check(Schema.isBetweenLength(1, MAX_DEALT_ROLES)),
  },
  Guess: { guess: RoleName },
  NextRound: {},
});
export type WhoAmIAction = typeof WhoAmIAction.Type;

export const WhoAmIEvent = Schema.TaggedUnion({
  RoleWritten: { author: PlayerId },
  RolesDealt: { count: Schema.Number },
  GuessingStarted: { turn: Schema.Number },
  GuessMissed: { playerId: PlayerId },
  RoleGuessed: { playerId: PlayerId, name: Schema.String },
  TurnPassed: { turn: Schema.Number },
  RoundEnded: { round: Schema.Number },
  RoundStarted: { round: Schema.Number },
});
export type WhoAmIEvent = typeof WhoAmIEvent.Type;

export const WhoAmIConfig = Schema.Struct({});
export type WhoAmIConfig = typeof WhoAmIConfig.Type;
