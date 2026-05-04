import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import QuizConfigFormWrapper from "./quiz-config-form.test-wrapper.svelte";
import type { ApiClient } from "$lib/core/api-client";

function createMockApiClient(): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn(),
    post: vi.fn().mockResolvedValue({ questions: [] }),
  };
}

describe("QuizConfigForm", () => {
  test("renders quiz setup card", () => {
    render(QuizConfigFormWrapper, {
      props: { roomCode: "ABC123", apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Quiz Setup")).toBeTruthy();
    expect(screen.getByText("Configure your quiz round")).toBeTruthy();
  });

  test("renders theme input", () => {
    render(QuizConfigFormWrapper, {
      props: { roomCode: "ABC123", apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Theme")).toBeTruthy();
    expect(screen.getByPlaceholderText("e.g. Space exploration, World War II")).toBeTruthy();
  });

  test("renders category select", () => {
    render(QuizConfigFormWrapper, {
      props: { roomCode: "ABC123", apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Category")).toBeTruthy();
  });

  test("renders difficulty select", () => {
    render(QuizConfigFormWrapper, {
      props: { roomCode: "ABC123", apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Difficulty")).toBeTruthy();
  });

  test("renders question count input", () => {
    render(QuizConfigFormWrapper, {
      props: { roomCode: "ABC123", apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Number of Questions")).toBeTruthy();
  });

  test("generate button is disabled when theme is empty", () => {
    render(QuizConfigFormWrapper, {
      props: { roomCode: "ABC123", apiClient: createMockApiClient() },
    });

    const button = screen.getByText("Generate & Start Quiz");
    expect(button).toHaveProperty("disabled", true);
  });
});
