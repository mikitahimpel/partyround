import { builtInSet } from "@partyround/game-board";
import { Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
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

const boardPack = decodePack({
  ...stored("p-board"),
  title: "Something for everyone",
  language: "en",
  gameId: "board",
  content: { set: builtInSet("en") },
});

const FIXTURE_PACKS: ReadonlyArray<Pack> = [quizPack, whoAmIPack, boardPack];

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
  board: boardPack,
};

const decodeNight = Schema.decodeUnknownSync(GameNight);

/** A saved night with a quiz and a who-am-i game, for the night builder's preview. */
export const FIXTURE_NIGHT: GameNight = decodeNight({
  ...stored("n1"),
  title: "Friday warm-up",
  scheduledFor: FIXTURE_TIME,
  notes: "Snacks at seven; the quiz first while people arrive.",
  rounds: [
    { gameId: "quiz", packId: "p-quiz" },
    { gameId: "who-am-i", packId: "p-whoami" },
  ],
});

const FIXTURE_NIGHTS: ReadonlyArray<GameNight> = [
  FIXTURE_NIGHT,
  decodeNight({
    ...stored("n2"),
    title: "Word night",
    rounds: [
      { gameId: "board", packId: "p-board" },
      { gameId: "quiz", packId: "p-quiz" },
      { gameId: "board", packId: "p-board" },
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

export const FIXTURE_PACK_LIST = FIXTURE_PACKS;

export const editorDraft = (gameId: GameModeId, filled: boolean): EditorDraft =>
  filled ? draftOf(FILLED_PACKS[gameId]) : emptyDraft(gameId, "en");
