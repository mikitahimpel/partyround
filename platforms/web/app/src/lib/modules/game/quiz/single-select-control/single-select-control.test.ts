import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import SingleSelectControl from "./single-select-control.svelte";

const options = [
  { id: "a", label: "Option A" },
  { id: "b", label: "Option B" },
  { id: "c", label: "Option C" },
];

describe("SingleSelectControl", () => {
  test("renders all options", () => {
    render(SingleSelectControl, {
      props: { options, selected: null, onSelect: vi.fn() },
    });

    expect(screen.getByText("Option A")).toBeTruthy();
    expect(screen.getByText("Option B")).toBeTruthy();
    expect(screen.getByText("Option C")).toBeTruthy();
  });

  test("calls onSelect when an option is clicked", async () => {
    const onSelect = vi.fn();
    render(SingleSelectControl, {
      props: { options, selected: null, onSelect },
    });

    await fireEvent.click(screen.getByText("Option B"));

    expect(onSelect).toHaveBeenCalledWith("b");
  });

  test("disables all buttons when disabled", () => {
    render(SingleSelectControl, {
      props: { options, selected: null, onSelect: vi.fn(), disabled: true },
    });

    const buttons = screen.getAllByRole("radio");
    for (const button of buttons) {
      expect(button).toHaveProperty("disabled", true);
    }
  });

  test("lays picture answers out as a grid of cards that keep their labels", () => {
    const pictured = options.map((option, index) => ({
      ...option,
      image: { imageId: `0b5d6c1e-1d2a-4c3b-8f4e-00000000000${index}` },
    }));
    render(SingleSelectControl, {
      props: { options: pictured, selected: null, onSelect: vi.fn() },
    });
    expect(screen.getByRole("radiogroup").classList).toContain("quiz-options--pictures");
    expect(screen.getAllByRole("img")).toHaveLength(3);
    expect(screen.getByRole("img", { name: "Option A" })).toBeTruthy();
    expect(screen.getByText("Option A")).toBeTruthy();
  });
});
