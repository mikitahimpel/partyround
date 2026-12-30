import { Arbitrary, Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { assertProperty, configuresCleanly } from "@partyround/game-sdk/testing";
import {
  MAX_PACK_QUESTIONS,
  PackQuestionFields,
  QuizContent,
  QuizPackContent,
  type PackQuestion,
} from "./content";
import { Quiz } from "./definition";
import { context, planning } from "./fixtures.test-support";

const decode = Schema.decodeUnknownResult(QuizPackContent);

const choice = {
  id: "q1",
  question: "Which planet is red?",
  controlType: "single-select",
  options: [
    { id: "a", label: "Mars" },
    { id: "b", label: "Venus" },
  ],
  correctAnswers: ["a"],
  difficulty: "easy",
};

const typed = {
  id: "q2",
  question: "Capital of France?",
  controlType: "text-input",
  options: [],
  correctAnswers: ["Paris"],
  difficulty: "easy",
  round: 1,
};

const issueOf = (input: unknown) => {
  const result = decode(input);
  return Result.isFailure(result) ? result.failure.message : "accepted";
};

describe("QuizPackContent", () => {
  it("accepts choice and text questions", () => {
    expect(Result.isSuccess(decode({ questions: [choice, typed] }))).toBe(true);
  });

  it("points at the answer that is not an option", () => {
    const wrong = { ...choice, correctAnswers: ["z"] };
    const message = issueOf({ questions: [wrong] });
    expect(message).toContain('"z" is not an option id');
    expect(message).toContain('["questions"][0]["correctAnswers"][0]');
  });

  it("refuses a single-select question with two answers", () => {
    const twice = { ...choice, correctAnswers: ["a", "b"] };
    expect(issueOf({ questions: [twice] })).toContain("one answer");
  });

  it("refuses options on a text question", () => {
    expect(issueOf({ questions: [{ ...typed, options: choice.options }] })).toContain("no options");
  });

  it("refuses repeated question ids", () => {
    expect(issueOf({ questions: [choice, { ...typed, id: "q1" }] })).toContain("ids must differ");
  });

  it("holds between 1 and the room's question limit", () => {
    expect(issueOf({ questions: [] })).not.toBe("accepted");
    const many = Array.from({ length: MAX_PACK_QUESTIONS + 1 }, (_, index) => ({
      ...typed,
      id: `q${index}`,
    }));
    expect(issueOf({ questions: many })).not.toBe("accepted");
    expect(issueOf({ questions: many.slice(0, MAX_PACK_QUESTIONS) })).toBe("accepted");
  });

  it("orders questions by round for the room", () => {
    const pack = Schema.decodeUnknownSync(QuizPackContent)({
      questions: [
        { ...choice, round: 2 },
        { ...typed, round: 1 },
      ],
    });
    const [configure] = QuizContent.toConfigure(pack, {});
    expect(configure?._tag === "Configure" && configure.questions.map((q) => q.id)).toEqual([
      "q2",
      "q1",
    ]);
  });

  it("plays a round set to topicGrid as a board", () => {
    const pack = Schema.decodeUnknownSync(QuizPackContent)({ questions: [choice] });
    const [configure] = QuizContent.toConfigure(pack, { topicGrid: true });
    expect(configure).toMatchObject({ _tag: "Configure", board: true });
  });
});

type Fields = typeof PackQuestionFields.Type;

const FILLER_OPTION = "None of these";

// The derived question already has 1–8 answer labels; a choice question turns them into options
// so its answers always name one of them.
const asQuestion = (fields: Fields, index: number): PackQuestion => {
  const id = `q${index}`;
  if (fields.controlType === "text-input") return { ...fields, id, options: [] };
  const labels = [...fields.correctAnswers, FILLER_OPTION];
  const options = labels.map((label, position) => ({ id: `o${position}`, label }));
  const answerCount = fields.controlType === "single-select" ? 1 : fields.correctAnswers.length;
  const correctAnswers = options.slice(0, answerCount).map((option) => option.id);
  return { ...fields, id, options, correctAnswers };
};

const questionLists = Arbitrary.array(Arbitrary.schema(PackQuestionFields), {
  minLength: 1,
  maxLength: MAX_PACK_QUESTIONS,
});

const packs = questionLists.pipe(
  Arbitrary.map((fields) => ({ questions: fields.map(asQuestion) })),
  Arbitrary.map(decode),
  Arbitrary.filter(Result.isSuccess),
  Arbitrary.map((result) => result.success),
);

describe("Quiz packs", () => {
  it("load into a planning quiz whatever the pack holds", async () => {
    const loads = configuresCleanly({
      content: QuizContent,
      definition: Quiz,
      initial: planning(),
      context: context(),
      settings: {},
    });
    await assertProperty(packs, loads, { runs: 50 });
  });
});
