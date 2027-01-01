import { Schema } from "effect";
import { Role } from "@partyround/schema";
import { isGuessed, isWritten, normalizeName } from "./cards";
import { WhoAmIState, type Card, type LastGuess } from "./schema";

/**
 * The last guess as a viewer may see it. A wrong guess can name a role still hidden from this
 * viewer (another player's card, or their own), so its words are left out for them.
 */
export const SeenGuess = Schema.Struct({
  number: Schema.Number,
  playerId: Schema.String,
  guess: Schema.optional(Schema.String),
  isRight: Schema.Boolean,
});
export type SeenGuess = typeof SeenGuess.Type;

const Roles = Schema.Array(Role);

// While writing, a card can be written yet hidden from its holder, so the flag says what the
// name cannot. In the later phases every card is written.
export const WritingRole = Schema.Struct({ ...Role.fields, written: Schema.Boolean });
export type WritingRole = typeof WritingRole.Type;

export const WhoAmIView = Schema.TaggedUnion({
  Writing: { round: Schema.Number, roles: Schema.Array(WritingRole) },
  Guessing: {
    round: Schema.Number,
    roles: Roles,
    turn: Schema.Number,
    lastGuess: Schema.optional(SeenGuess),
  },
  RoundOver: {
    round: Schema.Number,
    roles: Roles,
    lastGuess: Schema.optional(SeenGuess),
    heldUntil: Schema.optional(Schema.Number),
  },
});
export type WhoAmIView = typeof WhoAmIView.Type;

type CardVisibility = (card: Card) => boolean;

const secretName = (card: Card) => (card.secret._tag === "Blank" ? null : card.secret.name);

const secretImage = (card: Card) => (card.secret._tag === "Blank" ? undefined : card.secret.image);

// The portrait is as secret as the name: it travels only to viewers who may read the name.
const portraitOf = (card: Card, visible: boolean) => {
  const image = visible ? secretImage(card) : undefined;
  return image === undefined ? {} : { image };
};

const toRole = (round: number, card: Card, visible: boolean): Role => ({
  createdBy: card.author,
  createdTo: card.holder,
  name: visible ? secretName(card) : null,
  ...portraitOf(card, visible),
  position: card.position,
  round,
  isGuessed: isGuessed(card),
});

const toWritingRole = (round: number, card: Card, visible: boolean): WritingRole => ({
  ...toRole(round, card, visible),
  written: isWritten(card),
});

const namesHiddenFrom = (cards: ReadonlyArray<Card>, isVisible: CardVisibility) =>
  new Set(
    cards
      .filter((card) => !isVisible(card))
      .map(secretName)
      .filter((name) => name !== null)
      .map(normalizeName),
  );

const seenGuess = (
  lastGuess: LastGuess | undefined,
  cards: ReadonlyArray<Card>,
  isVisible: CardVisibility,
) => {
  if (lastGuess === undefined) return {};
  if (!namesHiddenFrom(cards, isVisible).has(normalizeName(lastGuess.guess))) return { lastGuess };
  const { guess: _hidden, ...rest } = lastGuess;
  return { lastGuess: rest };
};

const project = (state: WhoAmIState, isVisible: CardVisibility): WhoAmIView => {
  const roles = (cards: ReadonlyArray<Card>, round: number) =>
    cards.map((card) => toRole(round, card, isVisible(card)));
  return WhoAmIState.match(state, {
    Writing: ({ round, cards }) => ({
      _tag: "Writing" as const,
      round,
      roles: cards.map((card) => toWritingRole(round, card, isVisible(card))),
    }),
    Guessing: ({ round, cards, turn, lastGuess }) => ({
      _tag: "Guessing" as const,
      round,
      turn,
      roles: roles(cards, round),
      ...seenGuess(lastGuess, cards, isVisible),
    }),
    RoundOver: ({ round, cards, lastGuess, heldUntil }) => ({
      _tag: "RoundOver" as const,
      round,
      roles: cards.map((card) => toRole(round, card, true)),
      ...seenGuess(lastGuess, cards, isVisible),
      ...(heldUntil === undefined ? {} : { heldUntil }),
    }),
  });
};

export const projectPlayer = (state: WhoAmIState, playerId: string): WhoAmIView =>
  project(state, (card) => card.holder !== playerId || isGuessed(card));

// The TV is watched by every player, so it shows only names that were already guessed.
export const projectDisplay = (state: WhoAmIState): WhoAmIView => project(state, isGuessed);
