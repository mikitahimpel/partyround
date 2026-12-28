import { Schema } from "effect";
import { defineContent } from "@partyround/game-core";
import { CANDIDATES_PER_ROUND, CLUES_PER_ROUND, GRID_SIZE, MAX_CYCLES, MIN_CYCLES } from "./rules";
import type { SignalAction } from "./schema/action";
import { Cycles } from "./schema/config";
import { Deck, DeckInput } from "./schema/deck";

export const SignalPackContent = Schema.Struct({ deck: Deck });
export const SignalPackInput = Schema.Struct({ deck: DeckInput });
export type SignalPackContent = typeof SignalPackContent.Type;

export const SignalRoundSettings = Schema.Struct({ cycles: Schema.optional(Cycles) });
export type SignalRoundSettings = typeof SignalRoundSettings.Type;

export const toConfigure = (
  content: SignalPackContent,
  settings: SignalRoundSettings,
): ReadonlyArray<SignalAction> => {
  const pick: SignalAction = { _tag: "PickDeck", deck: content.deck };
  if (settings.cycles === undefined) return [pick];
  return [pick, { _tag: "SetCycles", cycles: settings.cycles }];
};

export const authoringGuide = `Signal: each round one player is the sender. Six candidate words
are shown and the sender secretly gets one of them; they pick ${CLUES_PER_ROUND} clue words from a
${GRID_SIZE}-word grid, revealed one at a time, and the others lock in a guess. Earlier correct
locks score more, and the sender scores for every player who got it.

A Signal pack is one deck:
- id: a short slug such as "kitchen"; title: the deck's name, at most 60 characters.
- locale: "en" or "ru", the language of every word.
- candidates: ${CANDIDATES_PER_ROUND}–80 concrete nouns the clues point to (30+ plays best).
- clues: ${GRID_SIZE}–160 evocative words (adjectives, places, feelings) that can hint at many
  candidates at once (40+ plays best).
- pictures (optional): [{ word, image }] for candidate words; the TV shows the target's picture
  when the round reveals it. image is { imageId, alt } from upload_image or
  { generate: "<prompt>", alt }. Each word must be one of the candidates.
Every word is 1–24 characters, and no word may appear twice in the deck, ignoring case.
Round settings: cycles (${MIN_CYCLES}–${MAX_CYCLES}) is how many times each player sends.`;

export const SignalContent = defineContent({
  id: "signal",
  content: SignalPackContent,
  input: SignalPackInput,
  settings: SignalRoundSettings,
  authoringGuide,
  toConfigure,
  summarize: (content) => ({ count: content.deck.candidates.length, unit: "words" }),
});
