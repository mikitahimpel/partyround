import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import MultiSelectControl from "./multi-select-control.svelte";

const options = [
  { id: "a", label: "Alpha" },
  { id: "b", label: "Beta" },
  { id: "c", label: "Gamma" },
];

describe("MultiSelectControl", () => {
  test("renders all options", () => {
    render(MultiSelectControl, {
      props: { options, selected: [], onToggle: vi.fn() },
    });

    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByText("Beta")).toBeTruthy();
    expect(screen.getByText("Gamma")).toBeTruthy();
  });

  test("calls onToggle when an option is clicked", async () => {
    const onToggle = vi.fn();
    render(MultiSelectControl, {
      props: { options, selected: [], onToggle },
    });

    await fireEvent.click(screen.getByText("Beta"));

    expect(onToggle).toHaveBeenCalledWith("b");
  });

  test("calls onToggle for each toggled option", async () => {
    const onToggle = vi.fn();
    render(MultiSelectControl, {
      props: { options, selected: ["a"], onToggle },
    });

    await fireEvent.click(screen.getByText("Alpha"));
    await fireEvent.click(screen.getByText("Gamma"));

    expect(onToggle).toHaveBeenCalledWith("a");
    expect(onToggle).toHaveBeenCalledWith("c");
    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  test("exposes options as checkboxes with their checked state", () => {
    render(MultiSelectControl, {
      props: { options, selected: ["b"], onToggle: vi.fn() },
    });

    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(3);
    expect(boxes[1].getAttribute("aria-checked")).toBe("true");
    expect(boxes[0].getAttribute("aria-checked")).toBe("false");
  });
});
