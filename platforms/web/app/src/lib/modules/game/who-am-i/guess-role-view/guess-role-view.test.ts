import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import GuessRoleWrapper from "./guess-role-view.test-wrapper.svelte";

describe("GuessRoleView", () => {
  test("renders the guess field", () => {
    render(GuessRoleWrapper, { props: { sendGame: vi.fn() } });

    expect(screen.getByLabelText("Your guess")).toBeTruthy();
    expect(screen.getByPlaceholderText("Who am I?")).toBeTruthy();
  });

  test("guess button is disabled when input is empty", () => {
    render(GuessRoleWrapper, { props: { sendGame: vi.fn() } });

    expect(screen.getByRole("button", { name: "Guess" })).toHaveProperty("disabled", true);
  });

  test("submits the guess and clears the field", async () => {
    const sendGame = vi.fn();
    render(GuessRoleWrapper, { props: { sendGame } });

    const input = screen.getByPlaceholderText("Who am I?");
    await fireEvent.input(input, { target: { value: "Napoleon" } });
    await fireEvent.click(screen.getByRole("button", { name: "Guess" }));

    expect(sendGame).toHaveBeenCalledWith({ _tag: "Guess", guess: "Napoleon" });
    expect(input).toHaveProperty("value", "");
  });

  test("shows an honest sending state", async () => {
    render(GuessRoleWrapper, { props: { sendGame: vi.fn(), isSending: true } });

    const button = screen.getByRole("button", { name: "Checking…" });
    expect(button).toHaveProperty("disabled", true);
    expect(button.getAttribute("aria-busy")).toBe("true");
  });
});
