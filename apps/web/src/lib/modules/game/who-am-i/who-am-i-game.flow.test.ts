import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/svelte";
import WhoAmIGameWrapper from "./who-am-i-game.test-wrapper.svelte";
import type { Player, Role } from "@partyround/schema";

const makePlayer = (overrides: Partial<Player>): Player =>
  ({
    userId: "u1",
    displayName: "Player 1",
    isAdmin: false,
    status: "ready",
    ...overrides,
  }) as Player;

const makeRole = (overrides: Partial<Role>): Role =>
  ({
    createdBy: "u1",
    createdTo: "u2",
    name: null,
    position: 0,
    round: 1,
    isGuessed: false,
    ...overrides,
  }) as Role;

const players = [
  makePlayer({ userId: "u1", isAdmin: true }),
  makePlayer({ userId: "u2" }),
];

describe("WhoAmIGame phase rendering", () => {
  test("planning phase renders CreateRoleForm", () => {
    render(WhoAmIGameWrapper, {
      props: {
        status: "planning",
        seed: {
          userId: "u1",
          players,
          gameState: {
            id: 1,
            status: "planning",
            activeRound: 1,
            activeRolePosition: null,
          } as never,
          roles: [
            makeRole({ createdBy: "u1", createdTo: "u2" }),
            makeRole({ createdBy: "u2", createdTo: "u1", position: 1 }),
          ],
        },
      },
    });

    // Planning phase shows the role-creation form
    expect(screen.getByText(/Choose a character/i)).toBeTruthy();
  });

  test("playing phase renders the GuessRoleForm above role cards", () => {
    render(WhoAmIGameWrapper, {
      props: {
        status: "playing",
        seed: {
          userId: "u1",
          players,
          gameState: {
            id: 1,
            status: "playing",
            activeRound: 1,
            activeRolePosition: 0,
          } as never,
          roles: [
            makeRole({
              createdBy: "u2",
              createdTo: "u1",
              name: "Sherlock Holmes",
              position: 0,
            }),
            makeRole({
              createdBy: "u1",
              createdTo: "u2",
              name: "Marie Curie",
              position: 1,
            }),
          ],
        },
      },
    });

    // GuessRoleForm renders with its input
    expect(screen.getAllByRole("textbox").length).toBeGreaterThan(0);
  });

  test("round-ended shows next-round host control", () => {
    render(WhoAmIGameWrapper, {
      props: {
        status: "round-ended",
        isAdmin: true,
        seed: {
          userId: "u1",
          players,
          gameState: {
            id: 1,
            status: "round-ended",
            activeRound: 1,
            activeRolePosition: 0,
          } as never,
          roles: [
            makeRole({
              createdBy: "u2",
              createdTo: "u1",
              name: "Sherlock Holmes",
              isGuessed: true,
            }),
            makeRole({
              createdBy: "u1",
              createdTo: "u2",
              name: "Marie Curie",
              position: 1,
              isGuessed: true,
            }),
          ],
        },
      },
    });

    expect(screen.getByRole("button", { name: /Next round/i })).toBeTruthy();
  });

  test("round-ended hides host control for attendees", () => {
    render(WhoAmIGameWrapper, {
      props: {
        status: "round-ended",
        isAdmin: false,
        seed: {
          userId: "u2",
          players,
          gameState: {
            id: 1,
            status: "round-ended",
            activeRound: 1,
            activeRolePosition: 0,
          } as never,
          roles: [
            makeRole({
              createdBy: "u2",
              createdTo: "u1",
              name: "Sherlock Holmes",
              isGuessed: true,
            }),
          ],
        },
      },
    });

    expect(screen.queryByRole("button", { name: /Next round/i })).toBeNull();
  });

  test("finished phase renders the dashboard link and revealed roles", () => {
    render(WhoAmIGameWrapper, {
      props: {
        status: "finished",
        seed: {
          userId: "u1",
          players,
          gameState: {
            id: 1,
            status: "finished",
            activeRound: 1,
            activeRolePosition: 0,
          } as never,
          roles: [
            makeRole({
              createdBy: "u2",
              createdTo: "u1",
              name: "Sherlock Holmes",
              isGuessed: true,
            }),
            makeRole({
              createdBy: "u1",
              createdTo: "u2",
              name: "Marie Curie",
              position: 1,
              isGuessed: true,
            }),
          ],
        },
      },
    });

    expect(screen.getByRole("link", { name: /Back to Dashboard/i })).toBeTruthy();
  });

  test("sendAction is called when guess form is submitted", async () => {
    const sendAction = vi.fn();
    render(WhoAmIGameWrapper, {
      props: {
        status: "playing",
        sendAction,
        seed: {
          userId: "u1",
          players,
          gameState: {
            id: 1,
            status: "playing",
            activeRound: 1,
            activeRolePosition: 0,
          } as never,
          roles: [
            makeRole({
              createdBy: "u2",
              createdTo: "u1",
              name: "Sherlock Holmes",
              position: 0,
            }),
          ],
        },
      },
    });

    const { fireEvent } = await import("@testing-library/svelte");
    const input = screen.getAllByRole("textbox")[0]!;
    await fireEvent.input(input, { target: { value: "Sherlock Holmes" } });
    await fireEvent.click(screen.getByRole("button", { name: /Guess/i }));
    expect(sendAction).toHaveBeenCalledWith("guess-role", { guess: "Sherlock Holmes" });
  });
});
