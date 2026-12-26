import { Array, Context, Effect, Layer, Schema } from "effect";
import { LanguageModel } from "effect/ai";
import { Deck, type DeckLocale } from "@partyround/game-signal";
import { AiGenerationError } from "../game-errors";
import { toAttemptError, withAttempts } from "./generation-attempts";

const MAX_ATTEMPTS = 2;
// More than one round needs (6 candidates, 16 clues), so later rounds deal fresh words.
const REQUESTED_CANDIDATES = 18;
const REQUESTED_CLUES = 36;
const DECK_ID_MAX_LENGTH = 64;
const AI_DECK_ID_PREFIX = "ai:";

const LANGUAGE_NAMES: Record<DeckLocale, string> = { en: "English", ru: "Russian" };

export type SignalDeckRequest = {
  readonly theme: string;
  readonly locale: DeckLocale;
};

const DeckSpec = Schema.Struct({
  title: Schema.String,
  candidates: Schema.Array(Schema.String),
  clues: Schema.Array(Schema.String),
});
type DeckSpec = typeof DeckSpec.Type;

const buildPrompt = (request: SignalDeckRequest): string =>
  [
    "Create a word deck for 'Signal', a party game of word associations.",
    `Theme: ${request.theme}`,
    `Language: ${LANGUAGE_NAMES[request.locale]}. Every word must be in this language.`,
    "",
    "Requirements:",
    `- ${REQUESTED_CANDIDATES} candidates: concrete, well-known nouns that fit the theme`,
    `- ${REQUESTED_CLUES} clues: single words (adjectives, nouns, verbs) that each relate to`,
    "  several candidates, so a player can hint at one candidate with three clues",
    "- One or two words per entry, at most 24 characters, no repeats anywhere in the deck",
    "- A short title for the deck, at most 60 characters",
    '- Return ONLY a JSON object: {"title":"...","candidates":[...],"clues":[...]}',
  ].join("\n");

const foldWord = (word: string) => word.trim().toLocaleLowerCase();

const isSameWord = (left: string, right: string) => foldWord(left) === foldWord(right);

const distinctWords = (words: ReadonlyArray<string>, taken: ReadonlyArray<string>) =>
  Array.dedupeWith(words, isSameWord).filter(
    (word) => foldWord(word).length > 0 && !taken.some((other) => isSameWord(other, word)),
  );

const assembleDeck = (spec: DeckSpec, request: SignalDeckRequest) => {
  const candidates = distinctWords(spec.candidates, []);
  const clues = distinctWords(spec.clues, candidates);
  return {
    id: `${AI_DECK_ID_PREFIX}${request.theme}`.slice(0, DECK_ID_MAX_LENGTH),
    title: spec.title,
    locale: request.locale,
    candidates,
    clues,
  };
};

const validateDeck = (spec: DeckSpec, request: SignalDeckRequest, attempt: number) =>
  Schema.decodeUnknownEffect(Deck)(assembleDeck(spec, request)).pipe(
    Effect.mapError(
      (issue) => new AiGenerationError({ message: `Invalid deck: ${issue.message}`, attempt }),
    ),
  );

const requestDeck = (
  languageModel: LanguageModel.LanguageModel,
  request: SignalDeckRequest,
  attempt: number,
) =>
  languageModel
    .generateObject({ prompt: buildPrompt(request), schema: DeckSpec, objectName: "signalDeck" })
    .pipe(
      Effect.mapError(toAttemptError(attempt)),
      Effect.flatMap((response) => validateDeck(response.value, request, attempt)),
    );

export class SignalDeckGeneratorService extends Context.Service<SignalDeckGeneratorService>()(
  "SignalDeckGeneratorService",
  {
    make: Effect.gen(function* () {
      const languageModel = yield* LanguageModel.LanguageModel;

      const generate = Effect.fn("SignalDeckGeneratorService.generate")(function* (
        request: SignalDeckRequest,
      ) {
        return yield* withAttempts(MAX_ATTEMPTS, (attempt) =>
          requestDeck(languageModel, request, attempt),
        );
      });

      return { generate };
    }),
  },
) {
  static readonly layer = Layer.effect(SignalDeckGeneratorService, SignalDeckGeneratorService.make);
}
