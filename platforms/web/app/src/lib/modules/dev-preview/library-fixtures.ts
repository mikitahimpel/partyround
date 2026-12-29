import { builtInSet } from "@partyround/game-board";
import { Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { builtInDeck } from "@partyround/game-signal";
import { GameNight, Pack } from "@partyround/protocol-library";
import type { GameModeId } from "@partyround/schema";
import { draftOf, emptyDraft, type EditorDraft } from "$lib/modules/library";

// Fixtures behind /dev/library: the packs list in every state and each game's editor, blank and
// filled, so the library can be checked without the API.

const FIXTURE_TIME = Date.UTC(2026, 11, 1);
const decodePack = Schema.decodeUnknownSync(Pack);

const stored = (id: string) => ({
  id,
  ownerId: "u1",
  source: "manual",
  createdAt: FIXTURE_TIME,
  updatedAt: FIXTURE_TIME,
});

const question = (index: number, text: string, answers: ReadonlyArray<string>) => ({
  id: `q${index}`,
  question: text,
  controlType: "single-select",
  options: answers.map((label, option) => ({ id: String.fromCharCode(97 + option), label })),
  correctAnswers: ["a"],
  difficulty: "easy",
});

const quizPack = decodePack({
  ...stored("p-quiz"),
  title: "Office trivia",
  language: "en",
  gameId: "quiz",
  content: {
    questions: [
      question(1, "Which planet has the most moons?", ["Saturn", "Jupiter", "Uranus"]),
      question(2, "What year did the web go public?", ["1991", "1989", "1995"]),
      question(3, "Which metal is liquid at room temperature?", ["Mercury", "Gallium"]),
    ],
  },
});

const whoAmIPack = decodePack({
  ...stored("p-whoami"),
  title: "Film heroes",
  language: "en",
  gameId: "who-am-i",
  content: {
    roles: ["Ellen Ripley", "Indiana Jones", "Mary Poppins", "Marty McFly"].map((name) => ({
      name,
    })),
  },
});

const signalPack = decodePack({
  ...stored("p-signal"),
  title: "City life",
  language: "en",
  gameId: "signal",
  content: { deck: builtInDeck("en") },
});

const boardPack = decodePack({
  ...stored("p-board"),
  title: "Something for everyone",
  language: "en",
  gameId: "board",
  content: { set: builtInSet("en") },
});

const FIXTURE_PACKS: ReadonlyArray<Pack> = [quizPack, whoAmIPack, signalPack, boardPack];

export type PacksResult = AsyncResult.AsyncResult<ReadonlyArray<Pack>, unknown>;

export const PACK_LIST_STATES: Readonly<Record<string, PacksResult>> = {
  loading: AsyncResult.initial(true),
  error: AsyncResult.fail("Network error"),
  empty: AsyncResult.success([]),
  filled: AsyncResult.success(FIXTURE_PACKS),
};

const FILLED_PACKS: Readonly<Record<GameModeId, Pack>> = {
  quiz: quizPack,
  "who-am-i": whoAmIPack,
  signal: signalPack,
  board: boardPack,
};

const decodeNight = Schema.decodeUnknownSync(GameNight);

const FIXTURE_NIGHTS: ReadonlyArray<GameNight> = [
  decodeNight({
    ...stored("n1"),
    title: "Friday warm-up",
    scheduledFor: FIXTURE_TIME,
    rounds: [
      { gameId: "quiz", packId: "p-quiz" },
      { gameId: "who-am-i", packId: "p-whoami" },
    ],
  }),
  decodeNight({
    ...stored("n2"),
    title: "Word night",
    rounds: [
      { gameId: "signal", packId: "p-signal" },
      { gameId: "quiz", packId: "p-quiz" },
      { gameId: "signal", packId: "p-signal" },
    ],
  }),
];

export type NightsResult = AsyncResult.AsyncResult<ReadonlyArray<GameNight>, unknown>;

export const NIGHT_LIST_STATES: Readonly<Record<string, NightsResult>> = {
  loading: AsyncResult.initial(true),
  error: AsyncResult.fail("Network error"),
  empty: AsyncResult.success([]),
  filled: AsyncResult.success(FIXTURE_NIGHTS),
};

export const editorDraft = (gameId: GameModeId, filled: boolean): EditorDraft =>
  filled ? draftOf(FILLED_PACKS[gameId]) : emptyDraft(gameId, "en");
