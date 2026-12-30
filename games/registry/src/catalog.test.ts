import { describe, expect, it } from "vitest";
import { GameModeId } from "@partyround/schema";
import { gameIds, gamePages } from "./catalog";
import { games } from "./games";

describe("game catalog", () => {
  it("lists every registered game once, in the registry's order", () => {
    expect(gameIds).toEqual(Object.keys(games));
    expect([...gameIds].sort()).toEqual([...GameModeId.literals].sort());
  });

  it("gives every game its own public page", () => {
    const pages = gameIds.map((id) => gamePages[id]);
    expect(new Set(pages).size).toBe(gameIds.length);
  });
});
