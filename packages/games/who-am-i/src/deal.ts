import { seededRandom, shuffle, type PlayerId } from "@partyround/game-core";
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
