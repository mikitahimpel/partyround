import type { ImageRef } from "@partyround/schema";

export type DeckPicture = { word: string; image: ImageRef };

// The deck compares words ignoring case and outer spaces, so pictures are keyed the same way.
export const foldWord = (word: string) => word.trim().toLocaleLowerCase();

export const pictureMap = (pictures: ReadonlyArray<DeckPicture> | undefined) =>
  new Map((pictures ?? []).map((picture) => [foldWord(picture.word), picture.image]));

/** Each candidate once, in the deck's order, so every word gets one picture slot. */
export const distinctCandidates = (candidates: ReadonlyArray<string>) => {
  const seen = new Set<string>();
  return candidates.filter((word) => {
    const folded = foldWord(word);
    if (seen.has(folded)) return false;
    seen.add(folded);
    return true;
  });
};

/**
 * The deck's pictures: one for each candidate that has one, in the candidates' order. Pictures of
 * words no longer among the candidates stay out, as the deck schema requires.
 */
export const deckPictures = (
  candidates: ReadonlyArray<string>,
  kept: ReadonlyMap<string, ImageRef>,
): Array<DeckPicture> =>
  distinctCandidates(candidates).flatMap((word) => {
    const image = kept.get(foldWord(word));
    return image === undefined ? [] : [{ word, image }];
  });
