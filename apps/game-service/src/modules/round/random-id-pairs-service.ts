import { err, ok } from "neverthrow";

export type Pair<T> = { from: T; to: T };

class NotEnoughIdsError extends Error {
  constructor() {
    super("Not enough ids to generate pairs.");
  }
}

class CouldNotGeneratePairsError extends Error {
  constructor() {
    super("Could not generate valid pairs after 1000 attempts.");
  }
}

/**
 * Takes a list of unique IDs and returns randomly matched pairs.
 * Each ID is used exactly once as `from` and once as `to`.
 */
export function generateRandomPairs<T>(ids: T[]) {
  if (ids.length < 2) {
    return err(new NotEnoughIdsError());
  }

  const fromList = [...ids];
  let toList = shuffle([...ids]);

  // Retry until there's no self-pair like { from: 'a', to: 'a' }
  let attempts = 0;
  while (hasSelfPair(fromList, toList)) {
    toList = shuffle([...ids]);
    attempts++;
    if (attempts > 1000) {
      return err(new CouldNotGeneratePairsError());
    }
  }

  return ok(
    fromList.map((from, index) => ({
      from,
      to: toList[index],
    })),
  );
}

function hasSelfPair<T>(fromList: T[], toList: T[]): boolean {
  return fromList.some((from, index) => from === toList[index]);
}

function shuffle<T>(array: T[]): T[] {
  // Fisher–Yates shuffle
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
