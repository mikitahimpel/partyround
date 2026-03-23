import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import GuessRoleWrapper from "./guess-role-view.test-wrapper.svelte";

describe("GuessRoleView", () => {
  test("renders the form", () => {
    render(GuessRoleWrapper, {
      props: { sendAction: vi.fn() },
    });

    expect(screen.getByText("Your Turn")).toBeTruthy();
    expect(screen.getByText("Guess who you are!")).toBeTruthy();
    expect(screen.getByPlaceholderText("Who am I?")).toBeTruthy();
  });

  test("guess button is disabled when input is empty", () => {
    render(GuessRoleWrapper, {
      props: { sendAction: vi.fn() },
    });

    expect(screen.getByText("Guess")).toHaveProperty("disabled", true);
  });

  test("submits the guess", async () => {
    const sendAction = vi.fn();
    render(GuessRoleWrapper, {
      props: { sendAction },
    });

    const input = screen.getByPlaceholderText("Who am I?");
    await fireEvent.input(input, { target: { value: "Napoleon" } });
    await fireEvent.click(screen.getByText("Guess"));

    expect(sendAction).toHaveBeenCalledWith("guess-role", { guess: "Napoleon" });
  });
});
