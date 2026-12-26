import { seededRandom, shuffle, type PlayerId } from "@partyround/game-core";
import { normalizeName } from "./cards";
import type { Card } from "./schema";

// Each player writes for the next one in a shuffled circle, so nobody writes their own card.
export const dealCards = (players: ReadonlyArray<PlayerId>, seed: number): ReadonlyArray<Card> => {
  const random = seededRandom(seed);
  const circle = shuffle(players, random);
  const positions = shuffle(
    circle.map((_, index) => index),
    random,
  );
  return circle.map((author, index) => ({
    author,
    holder: circle[(index + 1) % circle.length] as PlayerId,
    position: positions[index] as number,
    secret: { _tag: "Blank" },
  }));
};

const distinctNames = (names: ReadonlyArray<string>) => {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = normalizeName(name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// Blank cards take shuffled names in turn; with fewer names than cards the rest stay blank and
// their authors write them by hand.
export const dealRoleNames = (
  cards: ReadonlyArray<Card>,
  names: ReadonlyArray<string>,
  seed: number,
): ReadonlyArray<Card> => {
  const taken = new Set(
    cards.flatMap((card) =>
      card.secret._tag === "Blank" ? [] : [normalizeName(card.secret.name)],
    ),
  );
  const free = distinctNames(names).filter((name) => !taken.has(normalizeName(name)));
  const drawn = shuffle(free, seededRandom(seed));
  let next = 0;
  return cards.map((card) => {
    if (card.secret._tag !== "Blank" || next >= drawn.length) return card;
    const name = drawn[next] as string;
    next += 1;
    return { ...card, secret: { _tag: "Written", name } };
  });
};
