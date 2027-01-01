import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import SubmitBar from "./submit-bar.svelte";

// The longest real answers run to about 80 characters.
const LONG_ANSWER =
  "The Great Library of Alexandria, founded under Ptolemy I Soter in the 3rd century";

describe("SubmitBar", () => {
  test("a long answer stays whole in the button's name and shortens inside its quotes", () => {
    render(SubmitBar, {
      props: {
        submitted: false,
        canSubmit: true,
        answerLabel: LONG_ANSWER,
        waitingCount: 3,
        onSubmit: vi.fn(),
      },
    });

    const button = screen.getByRole("button", { name: `Send “${LONG_ANSWER}”` });
    const answer = button.querySelector(".submit-bar__answer");
    // The answer is its own shrinking span between the quotes, with the whole text in its title.
    expect(answer?.textContent).toBe(LONG_ANSWER);
    expect(answer?.getAttribute("title")).toBe(LONG_ANSWER);
    expect(answer?.nextSibling?.textContent).toBe("”");
    expect(button.classList.contains("submit-bar__button")).toBe(true);
  });

  test("several answers are counted, not named", () => {
    render(SubmitBar, {
      props: {
        submitted: false,
        canSubmit: true,
        answerLabel: "A, B",
        answerCount: 2,
        waitingCount: 3,
        onSubmit: vi.fn(),
      },
    });

    expect(screen.getByRole("button", { name: "Send 2 answers" })).toBeTruthy();
  });

  test("after sending, the answer sent and who is still out", () => {
    render(SubmitBar, {
      props: { submitted: true, answerLabel: LONG_ANSWER, waitingCount: 1, onSubmit: vi.fn() },
    });

    expect(screen.getByText(`Answer “${LONG_ANSWER}” sent`)).toBeTruthy();
    expect(screen.getByText("Waiting for 1 more player")).toBeTruthy();
  });
});
