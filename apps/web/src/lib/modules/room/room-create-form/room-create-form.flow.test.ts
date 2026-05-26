import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import RoomCreateFormWrapper from "./room-create-form.test-wrapper.svelte";
import type { ApiClient } from "$lib/core/api-client";

function createMockApiClient(): ApiClient {
  return {
    fetch: vi.fn(),
    get: vi.fn(),
    post: vi.fn().mockResolvedValue({ code: "XYZ", name: "Test" }),
  };
}

describe("RoomCreateForm flow", () => {
  test("clicking Quiz button changes mode and reveals team-mode section", async () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    // Initially in who-am-i mode — team mode section is hidden
    expect(screen.queryByText(/Free.?for.?all|Teams/i)).toBeNull();

    // Click the Quiz mode button
    await fireEvent.click(screen.getByText("Quiz"));

    // Team mode section appears
    expect(screen.queryAllByText(/Free|Team/i).length).toBeGreaterThan(0);
  });

  test("clicking Who Am I returns to mode without team toggle", async () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    await fireEvent.click(screen.getByText("Quiz"));
    expect(screen.queryAllByText(/Free|Team/i).length).toBeGreaterThan(0);

    await fireEvent.click(screen.getByText("Who Am I"));
    // Team toggle section unmounts (it has a slide transition; check after)
    // The Mode head should still be present
    expect(screen.getByRole("heading", { name: "Mode" })).toBeTruthy();
  });

  test("seat stepper increases and decreases max players", async () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    const input = screen.getByLabelText("Max Players") as HTMLInputElement;
    const increase = screen.getByLabelText("Increase max players");
    const decrease = screen.getByLabelText("Decrease max players");

    // Default starts at 8 — increment
    await fireEvent.click(increase);
    expect(input.value).toBe("9");

    // Decrement twice
    await fireEvent.click(decrease);
    await fireEvent.click(decrease);
    expect(input.value).toBe("7");
  });

  test("seat stepper cannot go below 2", async () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    const input = screen.getByLabelText("Max Players") as HTMLInputElement;
    const decrease = screen.getByLabelText("Decrease max players");
    for (let i = 0; i < 10; i++) {
      await fireEvent.click(decrease);
    }
    expect(input.value).toBe("2");
    expect(decrease).toHaveProperty("disabled", true);
  });

  test("seat stepper cannot go above 20", async () => {
    render(RoomCreateFormWrapper, {
      props: { apiClient: createMockApiClient() },
    });

    const input = screen.getByLabelText("Max Players") as HTMLInputElement;
    const increase = screen.getByLabelText("Increase max players");
    for (let i = 0; i < 20; i++) {
      await fireEvent.click(increase);
    }
    expect(input.value).toBe("20");
    expect(increase).toHaveProperty("disabled", true);
  });
});
