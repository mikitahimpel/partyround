import { describe, test, expect } from "vitest";
import { render, screen } from "@testing-library/svelte";
import RoleCard from "./role-card.svelte";

describe("RoleCard", () => {
  const baseRole = {
    createdBy: "u1",
    createdTo: "u2",
    name: "Einstein",
    round: 1,
    position: 0,
    isGuessed: false,
  };

  test("falls back to the createdTo user id", () => {
    render(RoleCard, {
      props: { role: baseRole, isCurrentUser: false },
    });

    expect(screen.getByText("u2")).toBeTruthy();
  });

  test("names the seat holder when their name is known", () => {
    render(RoleCard, {
      props: { role: baseRole, isCurrentUser: false, seatName: "Ben" },
    });

    expect(screen.getByText("Ben")).toBeTruthy();
    expect(screen.getByText("Round 1")).toBeTruthy();
  });

  test("seals the identity when the role is not guessed", () => {
    render(RoleCard, {
      props: { role: { ...baseRole, isGuessed: false }, isCurrentUser: false },
    });

    expect(screen.getByText("Secret identity")).toBeTruthy();
    expect(screen.queryByText("Einstein")).toBeNull();
  });

  test("shows role name when guessed", () => {
    render(RoleCard, {
      props: { role: { ...baseRole, isGuessed: true }, isCurrentUser: false },
    });

    expect(screen.getByText("Einstein")).toBeTruthy();
  });

  test("applies current user styling", () => {
    const { container } = render(RoleCard, {
      props: { role: baseRole, isCurrentUser: true },
    });

    const card = container.querySelector(".role-card-frame--current");
    expect(card).toBeTruthy();
  });

  test("does not apply current user styling for non-current user", () => {
    const { container } = render(RoleCard, {
      props: { role: baseRole, isCurrentUser: false },
    });

    const card = container.querySelector(".role-card-frame--current");
    expect(card).toBeNull();
  });
});
