import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import type { QuizQuestion } from "@partyround/schema";
import { QuizContent, QuizPackContent, QuizPackInput } from "./content";
import { Quiz } from "./definition";
import { applyOk, HOST, PLAYERS, planning } from "./fixtures.test-support";

const FLAG_FR = "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f";
const FLAG_IT = "1c6e7d2f-2e3b-4d4c-9a5f-6b7c8d9e0f1a";
const MAP = "2d7f8e3a-3f4c-4e5d-8b6a-7c8d9e0f1a2b";

const pictureQuestion = {
  id: "flags",
  question: "Which flag is France's?",
  image: { imageId: MAP, alt: "A map of Europe" },
  controlType: "single-select",
  options: [
    { id: "fr", label: "France", image: { imageId: FLAG_FR, alt: "Blue, white and red" } },
    { id: "it", label: "Italy", image: { imageId: FLAG_IT, alt: "Green, white and red" } },
  ],
  correctAnswers: ["fr"],
  difficulty: "easy",
} as const;

const accepts = (schema: Schema.Codec<unknown, unknown>, input: unknown) =>
  Result.isSuccess(Schema.decodeUnknownResult(schema)(input));

const started = () => {
  const content = Schema.decodeUnknownSync(QuizPackContent)({ questions: [pictureQuestion] });
  const [configure] = QuizContent.toConfigure(content, {});
  return applyOk(planning(), HOST, configure!);
};

describe("Quiz pictures in packs", () => {
  it("stores pictures on questions and options", () => {
    expect(accepts(QuizPackContent, { questions: [pictureQuestion] })).toBe(true);
  });

  it("keeps a picture to draw out of a stored pack but takes it from an author", () => {
    const drawn = { ...pictureQuestion, image: { generate: "A map of Europe" } };
    expect(accepts(QuizPackContent, { questions: [drawn] })).toBe(false);
    expect(accepts(QuizPackInput, { questions: [drawn] })).toBe(true);
  });

  it("carries the pictures into the room's questions", () => {
    const state = started();
    if (state._tag !== "Answering") throw new Error("expected Answering");
    const [question] = state.questions as ReadonlyArray<QuizQuestion>;
    expect(question?.image?.imageId).toBe(MAP);
    expect(question?.options.map((option) => option.image?.imageId)).toEqual([FLAG_FR, FLAG_IT]);
  });
});

describe("Quiz pictures on screens", () => {
  it("shows the question and every option picture, answer or not, to players and TV", () => {
    const state = started();
    const views = [
      Quiz.projectDisplay(state),
      ...PLAYERS.map((id) => Quiz.projectPlayer(state, id)),
    ];
    for (const view of views) {
      if (view._tag !== "Answering") throw new Error("expected Answering");
      const [question] = view.questions;
      expect(question?.image?.imageId).toBe(MAP);
      expect(question?.options.every((option) => option.image !== undefined)).toBe(true);
      expect(JSON.stringify(view)).not.toContain("correctAnswers");
    }
  });

  it("does not tell the answer's picture apart from the others before the reveal", () => {
    const view = Quiz.projectDisplay(started());
    if (view._tag !== "Answering") throw new Error("expected Answering");
    const [question] = view.questions;
    const shapes = question?.options.map((option) => Object.keys(option.image ?? {}).sort());
    expect(new Set(shapes?.map((keys) => keys.join()))).toEqual(new Set(["alt,imageId"]));
  });
});
