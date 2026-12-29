import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import InterviewChat from "./interview-chat.svelte";

const STEPS = ["Writing questions…", "Checking the answers…", "Putting the pack together…"];

const renderThinking = () =>
  render(InterviewChat, {
    props: {
      messages: [{ role: "user", text: "Kids" }],
      choices: [],
      thinking: true,
      progressSteps: STEPS,
      failure: undefined,
      maxLength: 500,
      onSend: () => {},
      onRetry: () => {},
      onWriteByHand: () => {},
    },
  });

const advance = async (ms: number) => {
  vi.advanceTimersByTime(ms);
  await tick();
};

// jsdom has no layout, so the chat's scroll-to-latest has nothing to call.
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  vi.useRealTimers();
});

describe("InterviewChat progress", () => {
  test("a short turn shows only the typing dots", async () => {
    vi.useFakeTimers();
    renderThinking();
    await advance(3000);
    expect(screen.getByLabelText("Thinking…")).toBeTruthy();
    expect(screen.queryByText(STEPS[0])).toBeNull();
  });

  test("a long turn tells its steps one by one and holds on the last", async () => {
    vi.useFakeTimers();
    renderThinking();
    await advance(4500);
    expect(screen.getByText(STEPS[0])).toBeTruthy();
    expect(screen.queryByText(STEPS[1])).toBeNull();
    await advance(4000);
    expect(screen.getByText(STEPS[1])).toBeTruthy();
    await advance(60_000);
    expect(
      screen
        .getAllByRole("listitem")
        .filter((item) => STEPS.includes(item.textContent?.trim() ?? "")),
    ).toHaveLength(3);
  });
});
