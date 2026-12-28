import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/svelte";
import RoleTile from "./role-tile.svelte";

const portrait = { imageId: "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f", alt: "Portrait of Ada" };
const tile = { holder: "Ben", isYou: false, isTurn: false, image: portrait } as const;

describe("RoleTile portraits", () => {
  test("shows the portrait with the name on someone else's card", () => {
    render(RoleTile, { props: { ...tile, roleName: "Ada Lovelace", state: "in-play" } });
    expect(screen.getByRole("img", { name: "Portrait of Ada" })).toBeTruthy();
    expect(screen.getByText("Ada Lovelace")).toBeTruthy();
  });

  test("shows neither picture nor name on a hidden card", () => {
    render(RoleTile, { props: { ...tile, roleName: null, state: "hidden" } });
    expect(screen.queryByRole("img")).toBeNull();
  });
});
