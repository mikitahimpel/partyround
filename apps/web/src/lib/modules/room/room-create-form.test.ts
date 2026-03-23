import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import RoomCreateFormWrapper from "./__test__/room-create-form-wrapper.svelte";
import type { ApiClient } from "$lib/core/api-client";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

function createMockApiClient(): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn(),
    post: vi.fn().mockResolvedValue({ code: "XYZ", name: "Test" }),
  };
}

describe("RoomCreateForm", () => {
  test("renders room name input", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Room Name")).toBeTruthy();
    expect(screen.getByPlaceholderText("Friday Game Night")).toBeTruthy();
  });

  test("renders game mode buttons", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    expect(screen.getByText("Who Am I")).toBeTruthy();
    expect(screen.getByText("Quiz")).toBeTruthy();
  });

  test("renders max players input", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    expect(screen.getByLabelText("Max Players")).toBeTruthy();
  });

  test("create button is disabled when name is empty", () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    const button = screen.getByText("Create Room");
    expect(button).toHaveProperty("disabled", true);
  });

  test("create button is enabled when name is entered", async () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    const input = screen.getByLabelText("Room Name");
    await fireEvent.input(input, { target: { value: "My Room" } });

    const button = screen.getByText("Create Room");
    expect(button).toHaveProperty("disabled", false);
  });
});
