import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import RoomCreateFormWrapper from "./room-create-form.test-wrapper.svelte";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

describe("RoomCreateForm", () => {
  test("renders game mode buttons", () => {
    render(RoomCreateFormWrapper);

    expect(screen.getByText("Who Am I")).toBeTruthy();
    expect(screen.getByText("Quiz")).toBeTruthy();
    expect(screen.getByText("Signal")).toBeTruthy();
  });

  test("renders mode and seats section heads", () => {
    render(RoomCreateFormWrapper);

    expect(screen.getByRole("heading", { name: "Mode" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Seats" })).toBeTruthy();
  });

  test("renders seat stepper input", () => {
    render(RoomCreateFormWrapper);

    expect(screen.getByLabelText("Max Players")).toBeTruthy();
  });

  test("renders decrease and increase seat buttons", () => {
    render(RoomCreateFormWrapper);

    expect(screen.getByLabelText("Decrease max players")).toBeTruthy();
    expect(screen.getByLabelText("Increase max players")).toBeTruthy();
  });
});
