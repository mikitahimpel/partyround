import { seededRandom, shuffle, type PlayerId } from "@partyround/game-core";
import { normalizeName } from "./cards";
import type { Card, DealtRole } from "./schema";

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

const distinctRoles = (roles: ReadonlyArray<DealtRole>) => {
  const seen = new Set<string>();
  return roles.filter((role) => {
    const key = normalizeName(role.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const writtenSecret = (role: DealtRole): Card["secret"] =>
  role.image === undefined
    ? { _tag: "Written", name: role.name }
    : { _tag: "Written", name: role.name, image: role.image };

// Blank cards take shuffled roles in turn; with fewer roles than cards the rest stay blank and
// their authors write them by hand.
export const dealRoles = (
  cards: ReadonlyArray<Card>,
  roles: ReadonlyArray<DealtRole>,
  seed: number,
): ReadonlyArray<Card> => {
  const taken = new Set(
    cards.flatMap((card) =>
      card.secret._tag === "Blank" ? [] : [normalizeName(card.secret.name)],
    ),
  );
  const free = distinctRoles(roles).filter((role) => !taken.has(normalizeName(role.name)));
  const drawn = shuffle(free, seededRandom(seed));
  let next = 0;
  return cards.map((card) => {
    if (card.secret._tag !== "Blank" || next >= drawn.length) return card;
    const role = drawn[next] as DealtRole;
    next += 1;
    return { ...card, secret: writtenSecret(role) };
  });
};
