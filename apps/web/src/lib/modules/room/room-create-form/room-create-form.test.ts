import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import RoomCreateFormWrapper from "./room-create-form.test-wrapper.svelte";
import type { ApiClient } from "$lib/core/api-client";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

function createMockApiClient(): ApiClient {
  return {
    call: vi.fn().mockResolvedValue({ code: "XYZ", name: "Test" }),
    postAuth: vi.fn(),
  };
}

describe("RoomCreateForm", () => {
  test("renders game mode buttons", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Who Am I")).toBeTruthy();
    expect(screen.getByText("Quiz")).toBeTruthy();
  });

  test("renders mode and seats section heads", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    expect(screen.getByRole("heading", { name: "Mode" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Seats" })).toBeTruthy();
  });

  test("renders seat stepper input", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Max Players")).toBeTruthy();
  });

  test("renders decrease and increase seat buttons", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Decrease max players")).toBeTruthy();
    expect(screen.getByLabelText("Increase max players")).toBeTruthy();
  });
});
