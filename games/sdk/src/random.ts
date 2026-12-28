const MULBERRY_INCREMENT = 0x6d2b79f5;
const UINT32_RANGE = 4294967296;

export type RandomSource = () => number;

// mulberry32: a tiny seeded generator, so a transition with the same seed deals the same cards.
export const seededRandom = (seed: number): RandomSource => {
  let state = seed >>> 0;
  return () => {
    state = (state + MULBERRY_INCREMENT) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
  };
};

export const shuffle = <A>(items: ReadonlyArray<A>, random: RandomSource): Array<A> => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = shuffled[index] as A;
    shuffled[index] = shuffled[swapIndex] as A;
    shuffled[swapIndex] = current;
  }
  return shuffled;
};
