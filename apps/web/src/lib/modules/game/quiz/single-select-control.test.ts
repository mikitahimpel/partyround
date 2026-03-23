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

    const buttons = screen.getAllByRole("button");
    for (const button of buttons) {
      expect(button).toHaveProperty("disabled", true);
    }
  });
});
