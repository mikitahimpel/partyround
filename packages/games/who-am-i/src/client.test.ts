import { describe, expect, it } from "vitest";
import type { Role } from "@partyround/schema";
import { projectWhoAmIClient } from "./client";

const role = (createdBy: string, createdTo: string, position: number, name: string | null) =>
  ({ createdBy, createdTo, position, name, round: 1, isGuessed: false }) satisfies Role;

const context = { viewer: "ana", seats: [] };

describe("who am i client projection", () => {
  it("knows whether the viewer has written their role", () => {
    const blank = [role("ana", "ben", 1, null), role("ben", "ana", 0, null)];
    const written = [role("ana", "ben", 1, "Frida"), role("ben", "ana", 0, null)];
    const view = (roles: ReadonlyArray<Role>) => ({ _tag: "Writing", round: 1, roles }) as const;
    expect(projectWhoAmIClient(view(blank), context).hasWritten).toBe(false);
    expect(projectWhoAmIClient(view(written), context).hasWritten).toBe(true);
  });

  it("sorts roles and finds whose turn it is", () => {
    const roles = [role("ana", "ben", 1, "Frida"), role("ben", "ana", 0, null)];
    const model = projectWhoAmIClient({ _tag: "Guessing", round: 1, roles, turn: 0 }, context);
    expect(model.roles.map((entry) => entry.position)).toEqual([0, 1]);
    expect(model.turnRole?.createdTo).toBe("ana");
    expect(model.isMyTurn).toBe(true);
  });
});
