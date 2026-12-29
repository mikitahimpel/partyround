import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/svelte";
import type { RevealModel, SideOutcome } from "@partyround/game-quiz";
import RevealPhase from "./reveal-phase.svelte";

const outcome = (overrides: Partial<SideOutcome>): SideOutcome => ({
  sideId: "ana",
  name: "Ana",
  isTeam: false,
  answered: true,
  isCorrect: true,
  points: 10,
  given: "Paris",
  isViewer: false,
  ...overrides,
});

const reveal = (viewer: SideOutcome | undefined): RevealModel => ({
  question: {
    id: "q1",
    question: "Capital of France?",
    controlType: "single-select",
    options: [
      { id: "a", label: "Paris" },
      { id: "b", label: "Lyon" },
    ],
    difficulty: "easy",
  },
  correctOptionIds: ["a"],
  correctLabels: ["Paris"],
  explanation: "Paris has been the capital since 987.",
  outcomes: [
    outcome({ isViewer: viewer?.sideId === "ana" }),
    outcome({ sideId: "ben", name: "Ben", isCorrect: false, points: 0, given: "Lyon" }),
    outcome({ sideId: "cleo", name: "Cleo", answered: false, isCorrect: false, given: undefined }),
  ],
  viewerOutcome: viewer,
});

const renderReveal = (viewer: SideOutcome | undefined, isAdmin = false, onNext = () => {}) =>
  render(RevealPhase, {
    props: {
      reveal: reveal(viewer),
      questionNumber: 1,
      totalQuestions: 2,
      mySelection: ["a"],
      isAdmin,
      nextStep: "question",
      onNext,
    },
  });

describe("RevealPhase", () => {
  test("tells the viewer how they did and shows the answer, why, and everyone's result", () => {
    renderReveal(outcome({ isViewer: true }));
    expect(screen.getByRole("status").textContent).toContain("Right! +10");
    expect(screen.getByText("Paris has been the capital since 987.")).toBeTruthy();
    expect(screen.getByText("Lyon", { selector: ".reveal__given-by" })).toBeTruthy();
    expect(screen.getByText("no answer")).toBeTruthy();
  });

  test("says when the viewer's team missed", () => {
    renderReveal(outcome({ isTeam: true, isCorrect: false, isViewer: true }));
    expect(screen.getByRole("status").textContent).toContain("Your team missed this one");
  });

  test("lets only the host move on", async () => {
    const onNext = vi.fn();
    renderReveal(undefined, true, onNext);
    await fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(onNext).toHaveBeenCalledOnce();
  });

  test("tells players the host moves on", () => {
    renderReveal(outcome({ isViewer: true }));
    expect(screen.queryByRole("button", { name: "Next question" })).toBeNull();
    expect(screen.getByText("The host moves on when everyone has seen it.")).toBeTruthy();
  });
});
