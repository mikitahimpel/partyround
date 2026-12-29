import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import StateFrame, { type FrameStatus } from "./state-frame.svelte";

const text = (value: string) => createRawSnippet(() => ({ render: () => `<p>${value}</p>` }));

function renderFrame(status: FrameStatus) {
  return render(StateFrame, {
    status,
    minBlockSize: "calc(3 * var(--row-height))",
    loadingLabel: "Loading rooms",
    loading: text("skeleton"),
    empty: text("no rooms"),
    error: text("failed"),
    children: text("rooms"),
  });
}

describe("StateFrame", () => {
  it.each([
    ["loading", "skeleton"],
    ["empty", "no rooms"],
    ["error", "failed"],
    ["ready", "rooms"],
  ] as const)("renders only the %s state", (status, shown) => {
    renderFrame(status);
    expect(screen.getByText(shown)).toBeInTheDocument();
    expect(screen.getAllByRole("paragraph")).toHaveLength(1);
  });

  it("keeps one footprint for every state", () => {
    const frames = (["loading", "empty", "error", "ready"] as const).map((status) => {
      const { container } = renderFrame(status);
      const frame = container.querySelector<HTMLElement>("[data-slot='state-frame']");
      return frame?.style.getPropertyValue("--state-min-block-size");
    });
    expect(new Set(frames)).toEqual(new Set(["calc(3 * var(--row-height))"]));
  });

  it("marks the loading state busy with a name", () => {
    renderFrame("loading");
    const region = screen.getByRole("status", { name: "Loading rooms" });
    expect(region).toHaveAttribute("aria-busy", "true");
  });
});
