import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import StateFrame, { type FrameStatus } from "./state-frame.svelte";

const text = (value: string) => createRawSnippet(() => ({ render: () => `<p>${value}</p>` }));

function renderFrame(status: FrameStatus, loadingDelayMs = 0) {
  return render(StateFrame, {
    status,
    loadingDelayMs,
    loadingLabel: "Loading rooms",
    loading: text("skeleton"),
    empty: text("no rooms"),
    error: text("failed"),
    children: text("rooms"),
  });
}

const sizerOf = (container: HTMLElement) =>
  container.querySelector("[data-slot='state-frame-sizer']");

describe("StateFrame", () => {
  it.each([
    ["loading", "skeleton"],
    ["empty", "no rooms"],
    ["error", "failed"],
    ["ready", "rooms"],
  ] as const)("shows only the %s state", (status, shown) => {
    renderFrame(status);
    expect(screen.getByText(shown)).toBeVisible();
    expect(screen.getAllByRole("paragraph")).toHaveLength(1);
  });

  it.each(["empty", "error"] as const)("sizes the %s state with a hidden skeleton", (status) => {
    const { container } = renderFrame(status);
    const sizer = sizerOf(container);
    expect(sizer).toHaveTextContent("skeleton");
    expect(sizer).toHaveAttribute("aria-hidden", "true");
    expect(sizer).toHaveAttribute("inert");
  });

  it.each(["loading", "ready"] as const)("adds no sizer when %s", (status) => {
    const { container } = renderFrame(status);
    expect(sizerOf(container)).toBeNull();
  });

  it("marks the loading state busy with a name", () => {
    renderFrame("loading");
    const region = screen.getByRole("status", { name: "Loading rooms" });
    expect(region).toHaveAttribute("aria-busy", "true");
  });

  describe("with a loading delay", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("shows the skeleton only after the delay", async () => {
      vi.useFakeTimers();
      renderFrame("loading", 150);
      expect(screen.queryByText("skeleton")).toBeNull();
      await vi.advanceTimersByTimeAsync(150);
      expect(screen.getByText("skeleton")).toBeVisible();
    });

    it("sizes the empty state at once", () => {
      vi.useFakeTimers();
      const { container } = renderFrame("empty", 150);
      expect(sizerOf(container)).toHaveTextContent("skeleton");
    });
  });
});
