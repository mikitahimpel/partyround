import type { Card } from "./schema";

export const normalizeName = (name: string) => name.trim().toLowerCase();

export const isWritten = (card: Card) => card.secret._tag !== "Blank";

export const isGuessed = (card: Card) => card.secret._tag === "Guessed";

export const unguessedCards = (cards: ReadonlyArray<Card>) =>
  cards.filter((card) => !isGuessed(card));

export const firstTurn = (cards: ReadonlyArray<Card>) =>
  Math.min(...cards.map((card) => card.position));

export const nextTurn = (cards: ReadonlyArray<Card>, turn: number) => {
  const remaining = unguessedCards(cards).map((card) => card.position);
  const later = remaining.filter((position) => position > turn);
  return Math.min(...(later.length > 0 ? later : remaining));
};

export const replaceCard = (cards: ReadonlyArray<Card>, card: Card) =>
  cards.map((current) => (current.author === card.author ? card : current));

export const cardWrittenBy = (cards: ReadonlyArray<Card>, playerId: string) =>
  cards.find((card) => card.author === playerId);

export const cardHeldBy = (cards: ReadonlyArray<Card>, playerId: string) =>
  cards.find((card) => card.holder === playerId);
