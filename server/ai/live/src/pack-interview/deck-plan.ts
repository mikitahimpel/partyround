import { Array as Arr, Schema } from "effect";
import { SignalPackContent } from "@partyround/game-signal";
import { foldText, type PlanFrame, type PlanGame } from "./plan-game";

const WORD_MAX_LENGTH = 24;
const DECK_TITLE_MAX_LENGTH = 60;
const DECK_ID_MAX_LENGTH = 64;
const MAX_CANDIDATES = 80;
const MAX_CLUES = 160;
const DEFAULT_CANDIDATES = 24;
const DEFAULT_CLUES = 40;
// One round shows 6 candidates on a grid of 16 clues.
const MIN_CANDIDATES = 6;
const MIN_CLUES = 16;
const FALLBACK_DECK_ID = "deck";

const DeckPlanSpec = Schema.Struct({
  candidates: Schema.Array(Schema.String),
  clues: Schema.Array(Schema.String),
});
type DeckPlanSpec = typeof DeckPlanSpec.Type;

const fitsWord = (word: string) => word.length > 0 && word.length <= WORD_MAX_LENGTH;

const distinctWords = (words: ReadonlyArray<string>, taken: ReadonlyArray<string>) => {
  const takenKeys = new Set(taken.map(foldText));
  const trimmed = words.map((word) => word.trim()).filter(fitsWord);
  return Arr.dedupeWith(trimmed, (left, right) => foldText(left) === foldText(right)).filter(
    (word) => !takenKeys.has(foldText(word)),
  );
};

const slugOf = (title: string) => {
  const slug = foldText(title)
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, DECK_ID_MAX_LENGTH);
  return slug === "" ? FALLBACK_DECK_ID : slug;
};

const picturesOf = (candidates: ReadonlyArray<string>, previous?: SignalPackContent) => {
  const kept = new Set(candidates.map(foldText));
  const pictures = (previous?.deck.pictures ?? []).filter((picture) =>
    kept.has(foldText(picture.word)),
  );
  return pictures.length === 0 ? {} : { pictures };
};

const deckOf = (spec: DeckPlanSpec, frame: PlanFrame, previous?: SignalPackContent) => {
  const candidates = distinctWords(spec.candidates, []).slice(0, MAX_CANDIDATES);
  const clues = distinctWords(spec.clues, candidates).slice(0, MAX_CLUES);
  const title = frame.title.trim().slice(0, DECK_TITLE_MAX_LENGTH).trim();
  return {
    id: previous?.deck.id ?? slugOf(title),
    title,
    locale: frame.language,
    candidates,
    clues,
    ...picturesOf(candidates, previous),
  };
};

export const deckPlan: PlanGame<DeckPlanSpec, SignalPackContent> = {
  spec: DeckPlanSpec,
  content: SignalPackContent,
  fields: [
    "content.candidates: concrete, well-known nouns that fit the theme; one is the secret word.",
    "content.clues: single evocative words (adjectives, nouns, verbs) that each relate to",
    "  several candidates, so three clues can point at one candidate.",
  ].join("\n"),
  size:
    `Write ${DEFAULT_CANDIDATES} candidates and ${DEFAULT_CLUES} clues unless the host wants ` +
    `another size; never fewer than ${MIN_CANDIDATES} candidates or ${MIN_CLUES} clues. Each ` +
    `word is 1-${WORD_MAX_LENGTH} characters and no word appears twice across both lists.`,
  describe: (content) => ({ candidates: content.deck.candidates, clues: content.deck.clues }),
  assemble: (spec, frame, previous) => ({ deck: deckOf(spec, frame, previous) }),
};
