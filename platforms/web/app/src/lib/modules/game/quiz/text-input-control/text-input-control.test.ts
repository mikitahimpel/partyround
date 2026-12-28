import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import TextInputControl from "./text-input-control.svelte";

describe("TextInputControl", () => {
  test("renders input with default placeholder", () => {
    render(TextInputControl, {
      props: { value: "", onSubmit: vi.fn() },
    });
    expect(screen.getByPlaceholderText("Type your answer...")).toBeTruthy();
  });

  test("renders input with custom placeholder", () => {
    render(TextInputControl, {
      props: { value: "", onSubmit: vi.fn(), placeholder: "Enter name" },
    });
    expect(screen.getByPlaceholderText("Enter name")).toBeTruthy();
  });

  test("renders submit button", () => {
    render(TextInputControl, {
      props: { value: "", onSubmit: vi.fn() },
    });
    expect(screen.getByRole("button", { name: "Submit answer" })).toBeTruthy();
  });

  test("submit button is disabled when value is empty", () => {
    render(TextInputControl, {
      props: { value: "", onSubmit: vi.fn() },
    });
    const button = screen.getByRole("button", { name: "Submit answer" });
    expect(button).toHaveProperty("disabled", true);
  });

  test("submit button is disabled when value is whitespace only", () => {
    render(TextInputControl, {
      props: { value: "   ", onSubmit: vi.fn() },
    });
    const button = screen.getByRole("button", { name: "Submit answer" });
    expect(button).toHaveProperty("disabled", true);
  });

  test("submit button is enabled when value has content", () => {
    render(TextInputControl, {
      props: { value: "hello", onSubmit: vi.fn() },
    });
    const button = screen.getByRole("button", { name: "Submit answer" });
    expect(button).toHaveProperty("disabled", false);
  });

  test("disables input and button when disabled prop is true", () => {
    render(TextInputControl, {
      props: { value: "hello", onSubmit: vi.fn(), disabled: true },
    });
    const button = screen.getByRole("button", { name: "Submit answer" });
    expect(button).toHaveProperty("disabled", true);
  });

  test("calls onSubmit with value on form submit", async () => {
    const onSubmit = vi.fn();
    render(TextInputControl, {
      props: { value: "my answer", onSubmit },
    });
    const form = screen.getByRole("button", { name: "Submit answer" }).closest("form")!;
    await fireEvent.submit(form);
    expect(onSubmit).toHaveBeenCalledWith("my answer");
  });
});
