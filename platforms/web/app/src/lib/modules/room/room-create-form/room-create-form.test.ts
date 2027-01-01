import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import RoomCreateFormWrapper from "./room-create-form.test-wrapper.svelte";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

describe("RoomCreateForm", () => {
  test("asks only how many the room holds, never for a game", () => {
    render(RoomCreateFormWrapper);

    expect(screen.getByRole("heading", { name: "Seats" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Mode" })).toBeNull();
    expect(screen.queryByText("Who Am I")).toBeNull();
  });

  test("renders seat stepper input", () => {
    render(RoomCreateFormWrapper);

    expect(screen.getByLabelText("Max players")).toBeTruthy();
  });

  test("renders decrease and increase seat buttons", () => {
    render(RoomCreateFormWrapper);

    expect(screen.getByLabelText("Decrease max players")).toBeTruthy();
    expect(screen.getByLabelText("Increase max players")).toBeTruthy();
  });
});
