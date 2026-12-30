import { describe, expect, test } from "vitest";
import { Schema } from "effect";
import { Pack } from "@partyround/protocol-library";
import { previewQuestionsOf, readyPacksFor } from "./ready-packs";

const decodePack = Schema.decodeUnknownSync(Pack);
const FIXTURE_TIME = Date.UTC(2026, 11, 1);

const quizPack = (id: string, source: string, language: string) =>
  decodePack({
    id,
    ownerId: "u1",
    source,
    createdAt: FIXTURE_TIME,
    updatedAt: FIXTURE_TIME,
    title: id,
    language,
    gameId: "quiz",
    content: {
      questions: [
        {
          id: "q1",
          question: "Which planet has the most moons?",
          controlType: "single-select",
          options: [
            { id: "a", label: "Saturn" },
            { id: "b", label: "Jupiter" },
          ],
          correctAnswers: ["a"],
          difficulty: "easy",
        },
      ],
    },
  });

describe("ready packs", () => {
  test("the host's own packs come first, then built-in ones in their language", () => {
    const packs = [
      quizPack("built-in-quiz-en", "built-in", "en"),
      quizPack("built-in-quiz-ru", "built-in", "ru"),
      quizPack("office", "manual", "en"),
      quizPack("drafted", "ai", "ru"),
    ];

    const ids = readyPacksFor(packs, "ru").map((pack) => pack.id);

    expect(ids).toEqual(["office", "drafted", "built-in-quiz-ru", "built-in-quiz-en"]);
  });

  test("a quiz pack previews its questions", () => {
    const pack = quizPack("office", "manual", "en");

    expect(previewQuestionsOf(pack).map((question) => question.id)).toEqual(["q1"]);
  });
});
