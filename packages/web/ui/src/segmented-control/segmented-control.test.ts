import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import SegmentedControl from "./segmented-control.svelte";

const options = [
  { value: "who-am-i", label: "Who Am I" },
  { value: "quiz", label: "Quiz" },
  { value: "signal", label: "Signal", disabled: true },
];

describe("SegmentedControl", () => {
  it("renders a labelled radio group with the selected segment checked", () => {
    render(SegmentedControl, { label: "Game", options, value: "quiz" });
    expect(screen.getByRole("radiogroup", { name: "Game" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Quiz" })).toHaveAttribute("data-state", "checked");
  });

  it("reports a new value when a segment is chosen", async () => {
    const onValueChange = vi.fn();
    render(SegmentedControl, { label: "Game", options, onValueChange });
    await fireEvent.click(screen.getByRole("radio", { name: "Quiz" }));
    expect(onValueChange).toHaveBeenCalledWith("quiz");
  });
});
