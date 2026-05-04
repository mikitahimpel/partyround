import { describe, test, expect } from "vitest";
import { Schema } from "effect";
import { QuizUISpec, QuizUIElement, type QuizUIElement as QuizUIElementType } from "./catalog";

type ElementOf<Type extends QuizUIElementType["type"]> = Extract<QuizUIElementType, { type: Type }>;

const decode = Schema.decodeUnknownSync(QuizUISpec);
const decodeElement = Schema.decodeUnknownSync(QuizUIElement);

describe("QuizUIElement", () => {
  test("decodes a valid question-card element", () => {
    const input = {
      type: "question-card",
      props: {
        questionText: "What is 2+2?",
        questionNumber: 1,
        totalQuestions: 5,
        difficulty: "easy",
      },
      children: ["answer-select"],
    };
    const result = decodeElement(input) as ElementOf<"question-card">;
    expect(result.type).toBe("question-card");
    expect(result.props.questionText).toBe("What is 2+2?");
  });

  test("decodes a question-card with optional fields", () => {
    const input = {
      type: "question-card",
      props: {
        questionText: "Hard question",
        questionNumber: 3,
        totalQuestions: 10,
        difficulty: "hard",
        timeLimit: 30,
        points: 100,
        explanation: "Because math",
      },
      children: [],
    };
    const result = decodeElement(input) as ElementOf<"question-card">;
    expect(result.props.timeLimit).toBe(30);
    expect(result.props.points).toBe(100);
    expect(result.props.explanation).toBe("Because math");
  });

  test("decodes a valid single-select element", () => {
    const input = {
      type: "single-select",
      props: {
        options: [
          { id: "a", label: "Option A" },
          { id: "b", label: "Option B" },
        ],
      },
      children: [],
    };
    const result = decodeElement(input) as ElementOf<"single-select">;
    expect(result.type).toBe("single-select");
  });

  test("decodes a valid multi-select element", () => {
    const input = {
      type: "multi-select",
      props: {
        options: [{ id: "x", label: "X" }],
        minSelect: 1,
        maxSelect: 3,
      },
      children: [],
    };
    const result = decodeElement(input) as ElementOf<"multi-select">;
    expect(result.type).toBe("multi-select");
    expect(result.props.minSelect).toBe(1);
  });

  test("decodes a valid text-input element", () => {
    const input = {
      type: "text-input",
      props: {
        placeholder: "Type here...",
        maxLength: 100,
        caseSensitive: false,
      },
      children: [],
    };
    const result = decodeElement(input) as ElementOf<"text-input">;
    expect(result.type).toBe("text-input");
    expect(result.props.caseSensitive).toBe(false);
  });

  test("decodes a valid hint element", () => {
    const input = {
      type: "hint",
      props: { text: "Think about geography" },
      children: [],
    };
    const result = decodeElement(input) as ElementOf<"hint">;
    expect(result.type).toBe("hint");
    expect(result.props.text).toBe("Think about geography");
  });

  test("decodes a valid image element", () => {
    const input = {
      type: "image",
      props: { url: "https://example.com/img.png", alt: "A map" },
      children: [],
    };
    const result = decodeElement(input) as ElementOf<"image">;
    expect(result.type).toBe("image");
  });

  test("rejects an unknown element type", () => {
    const input = {
      type: "unknown-type",
      props: {},
      children: [],
    };
    expect(() => decodeElement(input)).toThrow();
  });

  test("rejects question-card missing required props", () => {
    const input = {
      type: "question-card",
      props: { questionText: "Missing fields" },
      children: [],
    };
    expect(() => decodeElement(input)).toThrow();
  });

  test("rejects single-select with non-array options", () => {
    const input = {
      type: "single-select",
      props: { options: "not-an-array" },
      children: [],
    };
    expect(() => decodeElement(input)).toThrow();
  });

  test("rejects invalid difficulty value", () => {
    const input = {
      type: "question-card",
      props: {
        questionText: "Q",
        questionNumber: 1,
        totalQuestions: 1,
        difficulty: "impossible",
      },
      children: [],
    };
    expect(() => decodeElement(input)).toThrow();
  });
});

describe("QuizUISpec", () => {
  test("decodes a valid spec with multiple elements", () => {
    const input = {
      root: "q1",
      elements: {
        q1: {
          type: "question-card",
          props: {
            questionText: "Capital of France?",
            questionNumber: 1,
            totalQuestions: 1,
            difficulty: "easy",
          },
          children: ["select1", "hint1"],
        },
        select1: {
          type: "single-select",
          props: {
            options: [
              { id: "a", label: "Paris" },
              { id: "b", label: "London" },
            ],
          },
          children: [],
        },
        hint1: {
          type: "hint",
          props: { text: "It starts with P" },
          children: [],
        },
      },
    };
    const result = decode(input);
    expect(result.root).toBe("q1");
    expect(Object.keys(result.elements)).toHaveLength(3);
  });

  test("decodes a minimal spec", () => {
    const input = {
      root: "only",
      elements: {
        only: {
          type: "hint",
          props: { text: "Hello" },
          children: [],
        },
      },
    };
    const result = decode(input);
    expect(result.root).toBe("only");
  });

  test("rejects spec missing root", () => {
    const input = {
      elements: {
        a: {
          type: "hint",
          props: { text: "Hi" },
          children: [],
        },
      },
    };
    expect(() => decode(input)).toThrow();
  });

  test("rejects spec missing elements", () => {
    const input = { root: "a" };
    expect(() => decode(input)).toThrow();
  });

  test("rejects spec with invalid element inside elements map", () => {
    const input = {
      root: "a",
      elements: {
        a: {
          type: "bogus",
          props: {},
          children: [],
        },
      },
    };
    expect(() => decode(input)).toThrow();
  });
});
