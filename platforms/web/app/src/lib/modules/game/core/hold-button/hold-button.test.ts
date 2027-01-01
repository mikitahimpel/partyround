import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createRawSnippet } from "svelte";
import { fireEvent, render, screen } from "@testing-library/svelte";
import HoldButton from "./hold-button.svelte";

const NOW = 100_000;
const HOLD_MS = 4_000;
const LONG_PRESS_MS = 600;
const label = createRawSnippet(() => ({ render: () => "<span>Next question</span>" }));

const renderHold = (until: number | undefined) => {
  const onPress = vi.fn();
  const onSkip = vi.fn();
  render(HoldButton, { until, holdMs: HOLD_MS, onPress, onSkip, children: label });
  return { onPress, onSkip, button: screen.getByRole("button", { name: "Next question" }) };
};

describe("HoldButton", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("counts down while held and does nothing on a tap", async () => {
    const { onPress, onSkip, button } = renderHold(NOW + HOLD_MS);
    expect(button.hasAttribute("data-held")).toBe(true);
    expect(screen.getByTestId("hold-ring").textContent).toContain("4");
    const hint = document.getElementById(button.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toContain("4 seconds left");
    await fireEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(onSkip).not.toHaveBeenCalled();
  });

  test("skips the wait on a long press", async () => {
    const { onPress, onSkip, button } = renderHold(NOW + HOLD_MS);
    await fireEvent.pointerDown(button);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    await fireEvent.pointerUp(button);
    await fireEvent.click(button);
    expect(onSkip).toHaveBeenCalledOnce();
    expect(onPress).not.toHaveBeenCalled();
  });

  test("lets a short press go once the hold is over", async () => {
    const { onPress, onSkip, button } = renderHold(NOW - 1);
    expect(button.hasAttribute("data-held")).toBe(false);
    expect(screen.queryByTestId("hold-ring")).toBeNull();
    await fireEvent.click(button);
    expect(onPress).toHaveBeenCalledOnce();
    expect(onSkip).not.toHaveBeenCalled();
  });

  test("is a plain button for a moment with no hold", async () => {
    const { onPress, button } = renderHold(undefined);
    await fireEvent.click(button);
    expect(onPress).toHaveBeenCalledOnce();
  });
});
