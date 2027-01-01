import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { memoryDatabase } from "@partyround/server-db/testing";
import { QuestionIndex } from "@partyround/server-ai-contract";
import type { QuizQuestion } from "@partyround/schema";
import { QuestionIndexLive } from "./question-index-live";
import { MAX_REPLACEMENT_ROUNDS, replaceRepeats } from "./replace-repeats";

const index = () => QuestionIndexLive.pipe(Layer.provide(memoryDatabase()));

const ANA = { ownerId: "ana" };
const ANA_ROOM = { ownerId: "ana", roomId: "room-1" };

const question = (id: string, text: string, answer: string): QuizQuestion => ({
  id,
  question: text,
  controlType: "text-input",
  options: [],
  correctAnswers: [answer],
  difficulty: "easy",
});

describe("QuestionIndexLive", () => {
  it.effect("finds what an owner has met, in any of their rooms, and nobody else's", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      const played = [{ question: "Who painted the Mona Lisa?", answer: "Leonardo da Vinci" }];
      yield* questions.record(ANA_ROOM, played, "played");
      const candidate = [{ question: "Who painted the Mona Lisa?", answer: "Leonardo" }];
      expect(yield* questions.repeats(ANA, candidate)).toHaveLength(1);
      expect(yield* questions.repeats({ ownerId: "bo" }, candidate)).toEqual([]);
    }).pipe(Effect.provide(index())),
  );

  it.effect("keeps one row per question however often it is recorded", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      const same = { question: "Capital of France?", answer: "Paris", theme: "Cities" };
      yield* questions.record(ANA, [same, same], "pack");
      yield* questions.record(ANA, [same], "played");
      expect(yield* questions.avoidList(ANA)).toEqual({ themes: ["Cities"], answers: ["Paris"] });
    }).pipe(Effect.provide(index())),
  );

  it.effect("records a pack larger than one insert can carry", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      const many = Array.from({ length: 60 }, (_, n) => ({
        question: `Question number ${n}?`,
        answer: `Answer ${n}`,
      }));
      yield* questions.record(ANA_ROOM, many, "pack");
      expect((yield* questions.avoidList(ANA)).answers).toHaveLength(40);
    }).pipe(Effect.provide(index())),
  );

  it.effect("lists the newest answers and themes first", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      yield* questions.record(ANA, [{ question: "Old?", answer: "Old", theme: "Past" }], "pack");
      yield* TestClock.adjust("1 minute");
      yield* questions.record(ANA, [{ question: "New?", answer: "New", theme: "Now" }], "pack");
      expect(yield* questions.avoidList(ANA)).toEqual({
        themes: ["Now", "Past"],
        answers: ["New", "Old"],
      });
    }).pipe(Effect.provide(index())),
  );
});

describe("replaceRepeats", () => {
  const MONA = question("q1", "Who painted the Mona Lisa?", "Leonardo da Vinci");
  const STARRY = question("q2", "Who painted The Starry Night?", "Vincent van Gogh");
  const SCREAM = question("q1", "Who painted The Scream?", "Edvard Munch");

  const regenerating = (batches: ReadonlyArray<ReadonlyArray<QuizQuestion>>) => {
    const counts: Array<number> = [];
    const regenerate = (count: number) =>
      Effect.sync(() => {
        counts.push(count);
        return batches[counts.length - 1] ?? [];
      });
    return { counts, regenerate };
  };

  it.effect("asks the model nothing when nothing repeats", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      const model = regenerating([]);
      const kept = yield* replaceRepeats(questions, ANA, EMPTY, [MONA, STARRY], model.regenerate);
      expect(kept).toEqual([MONA, STARRY]);
      expect(model.counts).toEqual([]);
    }).pipe(Effect.provide(index())),
  );

  it.effect("regenerates only the repeated question, in its place, with a fresh id", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      yield* questions.record(ANA, [{ question: MONA.question, answer: "Leonardo" }], "played");
      const model = regenerating([[SCREAM]]);
      const kept = yield* replaceRepeats(questions, ANA, EMPTY, [MONA, STARRY], model.regenerate);
      expect(kept.map((entry) => entry.question)).toEqual([SCREAM.question, STARRY.question]);
      expect(new Set(kept.map((entry) => entry.id)).size).toBe(2);
      expect(model.counts).toEqual([1]);
    }).pipe(Effect.provide(index())),
  );

  it.effect("leaves a repeat out without asking the model once time is short", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      yield* questions.record(ANA, [{ question: MONA.question, answer: "Leonardo" }], "played");
      const model = regenerating([[SCREAM]]);
      const noTime = Effect.succeed(false);
      const kept = yield* replaceRepeats(
        questions,
        ANA,
        EMPTY,
        [MONA, STARRY],
        model.regenerate,
        noTime,
      );
      expect(kept).toEqual([STARRY]);
      expect(model.counts).toEqual([]);
    }).pipe(Effect.provide(index())),
  );

  it.effect("gives up after a bounded number of rounds and leaves the repeat out", () =>
    Effect.gen(function* () {
      const questions = yield* QuestionIndex;
      yield* questions.record(ANA, [{ question: MONA.question, answer: "Leonardo" }], "played");
      const model = regenerating([[MONA], [MONA], [MONA]]);
      const kept = yield* replaceRepeats(questions, ANA, EMPTY, [MONA, STARRY], model.regenerate);
      expect(kept).toEqual([STARRY]);
      expect(model.counts).toHaveLength(MAX_REPLACEMENT_ROUNDS);
    }).pipe(Effect.provide(index())),
  );
});

const EMPTY = { themes: [], answers: [] };
