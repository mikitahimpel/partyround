import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import QuizRenderer from "./quiz-renderer.svelte";
import type { QuizUISpec } from "@party-games/schema/quiz-ui/catalog";

function makeSpec(overrides?: Partial<QuizUISpec>): QuizUISpec {
  return {
    root: "q1",
    elements: {
      q1: {
        type: "question-card",
        props: {
          questionText: "What is 2+2?",
          questionNumber: 1,
          totalQuestions: 5,
          difficulty: "easy",
        },
        children: ["select1"],
      },
      select1: {
        type: "single-select",
        props: {
          options: [
            { id: "a", label: "3" },
            { id: "b", label: "4" },
          ],
        },
        children: [],
      },
    },
    ...overrides,
  };
}

describe("QuizRenderer", () => {
  test("renders question text from spec", () => {
    render(QuizRenderer, { props: { spec: makeSpec() } });
    expect(screen.getByText("What is 2+2?")).toBeTruthy();
  });

  test("renders single-select options from spec", () => {
    render(QuizRenderer, { props: { spec: makeSpec() } });
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
  });

  test("calls onSelect when a single-select option is clicked", async () => {
    const onSelect = vi.fn();
    render(QuizRenderer, { props: { spec: makeSpec(), onSelect } });

    await fireEvent.click(screen.getByText("4"));
    expect(onSelect).toHaveBeenCalledWith("b");
  });

  test("renders a hint element", () => {
    const spec: QuizUISpec = {
      root: "h1",
      elements: {
        h1: {
          type: "hint",
          props: { text: "Think carefully" },
          children: [],
        },
      },
    };
    render(QuizRenderer, { props: { spec } });
    expect(screen.getByText("Think carefully")).toBeTruthy();
  });

  test("renders an image element", () => {
    const spec: QuizUISpec = {
      root: "img1",
      elements: {
        img1: {
          type: "image",
          props: { url: "https://example.com/photo.jpg", alt: "A photo" },
          children: [],
        },
      },
    };
    render(QuizRenderer, { props: { spec } });
    const img = screen.getByAltText("A photo");
    expect(img).toBeTruthy();
    expect(img.getAttribute("src")).toBe("https://example.com/photo.jpg");
  });

  test("renders multi-select options", () => {
    const spec: QuizUISpec = {
      root: "ms",
      elements: {
        ms: {
          type: "multi-select",
          props: {
            options: [
              { id: "x", label: "Alpha" },
              { id: "y", label: "Beta" },
            ],
          },
          children: [],
        },
      },
    };
    render(QuizRenderer, { props: { spec } });
    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByText("Beta")).toBeTruthy();
  });

  test("renders text-input element", () => {
    const spec: QuizUISpec = {
      root: "ti",
      elements: {
        ti: {
          type: "text-input",
          props: { placeholder: "Your answer..." },
          children: [],
        },
      },
    };
    render(QuizRenderer, { props: { spec } });
    expect(screen.getByPlaceholderText("Your answer...")).toBeTruthy();
  });

  test("handles unknown root element gracefully", () => {
    const spec: QuizUISpec = {
      root: "nonexistent",
      elements: {},
    };
    // Should not throw; just renders nothing
    const { container } = render(QuizRenderer, { props: { spec } });
    expect(container.innerHTML).toBeDefined();
  });
});
