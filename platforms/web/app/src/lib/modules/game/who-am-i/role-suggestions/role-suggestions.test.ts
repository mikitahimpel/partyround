import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import RoleSuggestions from "./role-suggestions.svelte";

describe("RoleSuggestions", () => {
  const suggestions = ["Albert Einstein", "Sherlock Holmes", "Cleopatra", "Mario", "Darth Vader"];

  test("renders suggestion chips", () => {
    render(RoleSuggestions, {
      props: { suggestions, onSelect: vi.fn(), loading: false },
    });

    for (const s of suggestions) {
      expect(screen.getByText(s)).toBeTruthy();
    }
  });

  test("calls onSelect when a chip is clicked", async () => {
    const onSelect = vi.fn();
    render(RoleSuggestions, {
      props: { suggestions, onSelect, loading: false },
    });

    await fireEvent.click(screen.getByText("Sherlock Holmes"));
    expect(onSelect).toHaveBeenCalledWith("Sherlock Holmes");
  });

  test("shows loading state", () => {
    render(RoleSuggestions, {
      props: { suggestions: [], onSelect: vi.fn(), loading: true },
    });

    expect(screen.getByTestId("loading-indicator")).toBeTruthy();
    expect(screen.getByText("Loading suggestions...")).toBeTruthy();
  });

  test("renders nothing when not loading and no suggestions", () => {
    const { container } = render(RoleSuggestions, {
      props: { suggestions: [], onSelect: vi.fn(), loading: false },
    });

    expect(container.querySelector("[data-testid='suggestions-list']")).toBeNull();
    expect(container.querySelector("[data-testid='loading-indicator']")).toBeNull();
  });

  test("calls onSelect with correct role for each chip", async () => {
    const onSelect = vi.fn();
    render(RoleSuggestions, {
      props: { suggestions, onSelect, loading: false },
    });

    await fireEvent.click(screen.getByText("Mario"));
    expect(onSelect).toHaveBeenCalledWith("Mario");

    await fireEvent.click(screen.getByText("Cleopatra"));
    expect(onSelect).toHaveBeenCalledWith("Cleopatra");
  });
});
