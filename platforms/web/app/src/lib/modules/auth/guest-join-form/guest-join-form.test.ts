import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry, type FakeFetch } from "$lib/core/test-registry.test-support";
import GuestJoinForm from "./guest-join-form.svelte";

const joinedRoom = {
  id: "r1",
  code: "ABC123",
  name: "Lobby",
  mode: "who-am-i",
  status: "created",
  maxPlayers: 8,
  createdBy: "host-1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
}));

const renderForm = (props: Record<string, unknown> = {}, respond?: FakeFetch) => {
  const test = makeTestRegistry(respond);
  render(RegistryScope, {
    props: { registry: test.registry, component: GuestJoinForm, innerProps: props },
  });
  return test;
};

describe("GuestJoinForm", () => {
  test("renders the form with input and button", () => {
    renderForm({ roomCode: "ABC123" });

    expect(screen.getByLabelText("Stage name")).toBeTruthy();
    expect(screen.getByPlaceholderText("What should friends call you?")).toBeTruthy();
    expect(screen.getByText("Enter room")).toBeTruthy();
    expect(screen.getByText("Add a stage name to enter this room.")).toBeTruthy();
  });

  test("submit button is disabled when input is empty", () => {
    renderForm({ roomCode: "ABC123" });

    const button = screen.getByText("Enter room");
    expect(button).toHaveProperty("disabled", true);
    expect(button.getAttribute("aria-describedby")).toBe("guest-join-submit-helper");
    expect(document.getElementById("guest-join-submit-helper")?.textContent).toBe(
      "Add a stage name to enter this room.",
    );
  });

  test("submit button is enabled when name is entered", async () => {
    renderForm({ roomCode: "ABC123" });

    const input = screen.getByLabelText("Stage name");
    await fireEvent.input(input, { target: { value: "John" } });

    const button = screen.getByText("Enter room");
    expect(button).toHaveProperty("disabled", false);
  });

  test("clicking enter room posts the guest join request", async () => {
    const { requests } = renderForm({ roomCode: "ABC123" }, () =>
      Response.json({ room: joinedRoom, userId: "guest-1", token: "guest-token" }),
    );

    const input = screen.getByLabelText("Stage name");
    await fireEvent.input(input, { target: { value: " John " } });
    await fireEvent.click(screen.getByText("Enter room"));

    await vi.waitFor(() =>
      expect(requests[0]).toMatchObject({
        method: "POST",
        url: "http://localhost/api/rooms/ABC123/join",
        body: { code: "ABC123", displayName: "John" },
      }),
    );
  });

  test("says the game has started, not that the host will pull the guest in", async () => {
    renderForm({ roomCode: "ABC123" }, () =>
      Response.json(
        { _tag: "GameInProgress", message: "The game has already started" },
        { status: 409 },
      ),
    );

    await fireEvent.input(screen.getByLabelText("Stage name"), { target: { value: "Ben" } });
    await fireEvent.click(screen.getByText("Enter room"));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(
      "This game has already started. You can join when the host sets up the next one.",
    );
  });

  test("offers the name the guest last played under", () => {
    localStorage.setItem("guestName", "Ana");
    renderForm({ roomCode: "ABC123" });

    expect((screen.getByLabelText("Stage name") as HTMLInputElement).value).toBe("Ana");
    expect(screen.getByText("Enter room")).toHaveProperty("disabled", false);
    localStorage.clear();
  });

  test("remembers the name after a successful join", async () => {
    renderForm({ roomCode: "ABC123" }, () =>
      Response.json({ room: joinedRoom, userId: "guest-1", token: "guest-token" }),
    );

    await fireEvent.input(screen.getByLabelText("Stage name"), { target: { value: " Ben " } });
    await fireEvent.click(screen.getByText("Enter room"));

    await vi.waitFor(() => expect(localStorage.getItem("guestName")).toBe("Ben"));
    localStorage.clear();
  });
});
