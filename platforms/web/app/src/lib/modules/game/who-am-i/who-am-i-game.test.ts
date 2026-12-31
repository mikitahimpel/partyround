import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import type { WhoAmIModel } from "@partyround/game-who-am-i";
import type { Player, Role } from "@partyround/schema";
import WhoAmIGame from "./who-am-i-game.svelte";

const NAMES = ["alice", "bob", "cara"] as const;

const players: ReadonlyArray<Player> = NAMES.map((name, index) => ({
  userId: name,
  displayName: name,
  isAdmin: index === 0,
  status: "ready",
}));

const role = (by: string, to: string, name: string | null, position: number, isGuessed = false) =>
  ({ createdBy: by, createdTo: to, name, position, round: 1, isGuessed }) satisfies Role;

const writing: WhoAmIModel = {
  phase: "Writing",
  round: 1,
  roles: [
    role("alice", "bob", null, 0),
    role("bob", "cara", "Ada", 1),
    role("cara", "alice", null, 2),
  ],
  guessedCount: 0,
  turnRole: undefined,
  isMyTurn: false,
  hasWritten: false,
  // cara has written alice's card, which stays hidden from alice.
  writers: ["bob", "cara"],
  lastGuess: undefined,
};

const guessingRoles = [
  role("alice", "bob", "Hayao Miyazaki", 0, true),
  role("bob", "cara", "Frida Kahlo", 1),
  role("cara", "alice", null, 2),
];

const guessing: WhoAmIModel = {
  phase: "Guessing",
  round: 1,
  roles: guessingRoles,
  guessedCount: 1,
  turnRole: guessingRoles[2],
  isMyTurn: true,
  hasWritten: true,
  writers: ["alice", "bob", "cara"],
  lastGuess: undefined,
};

const renderGame = (props: Partial<Parameters<typeof WhoAmIGame>[1]> = {}) => {
  const onAction = vi.fn();
  render(WhoAmIGame, {
    props: {
      status: "planning",
      model: writing,
      players,
      userId: "alice",
      isAdmin: true,
      isSending: false,
      onAction,
      ...props,
    },
  });
  return onAction;
};

describe("WhoAmIGame", () => {
  test("writing names the assigned player and counts written roles", () => {
    renderGame();

    expect(screen.getByRole("heading", { name: "Write a role for bob" })).toBeTruthy();
    expect(screen.getAllByText("2 of 3 written").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Round 1").length).toBeGreaterThan(0);
  });

  test("written shows the role the viewer wrote", () => {
    const roles = writing.roles.map((entry) =>
      entry.createdBy === "alice" ? { ...entry, name: "Beyoncé" } : entry,
    );
    const writers = ["alice", ...writing.writers];
    renderGame({ model: { ...writing, roles, hasWritten: true, writers } });

    expect(screen.getByText("Your role for bob")).toBeTruthy();
    expect(screen.getByText("Beyoncé")).toBeTruthy();
  });

  test("my turn sends a guess and keeps the viewer's role hidden", async () => {
    const onAction = renderGame({ status: "playing", model: guessing });

    expect(screen.getByRole("heading", { name: "Your turn to guess" })).toBeTruthy();
    expect(screen.getByText("Hidden from you")).toBeTruthy();
    expect(screen.queryByText("???")).toBeNull();

    await fireEvent.input(screen.getByLabelText("Your guess"), { target: { value: "Ada" } });
    await fireEvent.click(screen.getByRole("button", { name: "Guess" }));
    expect(onAction).toHaveBeenCalledWith({ _tag: "Guess", guess: "Ada" });
  });

  test("their turn names the guesser and shows the role they chase", () => {
    renderGame({
      status: "playing",
      model: { ...guessing, turnRole: guessingRoles[1], isMyTurn: false },
    });

    expect(screen.getByRole("heading", { name: "cara is guessing" })).toBeTruthy();
    expect(screen.getByText("cara is trying to guess")).toBeTruthy();
    expect(screen.getByText("Round 1")).toBeTruthy();
  });

  test("round over lets the host deal the next round", async () => {
    const onAction = renderGame({
      status: "round-ended",
      model: { ...guessing, phase: "RoundOver", turnRole: undefined, isMyTurn: false },
    });

    await fireEvent.click(screen.getByRole("button", { name: "Deal the next round" }));
    expect(onAction).toHaveBeenCalledWith({ _tag: "NextRound" });
  });

  test("round over tells guests who deals next", () => {
    renderGame({
      status: "round-ended",
      isAdmin: false,
      model: { ...guessing, phase: "RoundOver", turnRole: undefined, isMyTurn: false },
    });

    expect(screen.getByText("Waiting for the host to deal the next round.")).toBeTruthy();
  });
});
