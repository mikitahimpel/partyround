import { describe, expect, it } from "vitest";
import type { Role } from "@partyround/schema";
import { projectWhoAmIClient } from "./client";
import type { WritingRole } from "./view";

const role = (createdBy: string, createdTo: string, position: number, name: string | null) =>
  ({ createdBy, createdTo, position, name, round: 1, isGuessed: false }) satisfies Role;

const writingRole = (role: Role, written: boolean): WritingRole => ({ ...role, written });

const context = { viewer: "ana", seats: [] };

const writingView = (roles: ReadonlyArray<WritingRole>) =>
  ({ _tag: "Writing", round: 1, roles }) as const;

describe("who am i client projection", () => {
  it("knows whether the viewer has written their role", () => {
    const blank = [
      writingRole(role("ana", "ben", 1, null), false),
      writingRole(role("ben", "ana", 0, null), false),
    ];
    const written = [
      writingRole(role("ana", "ben", 1, "Frida"), true),
      writingRole(role("ben", "ana", 0, null), false),
    ];
    expect(projectWhoAmIClient(writingView(blank), context).hasWritten).toBe(false);
    expect(projectWhoAmIClient(writingView(written), context).hasWritten).toBe(true);
  });

  it("counts the card hidden from the viewer once it is written", () => {
    const roles = [
      writingRole(role("ana", "ben", 1, null), false),
      writingRole(role("ben", "ana", 0, null), true),
      writingRole(role("cleo", "dan", 2, "Pikachu"), true),
    ];
    const model = projectWhoAmIClient(writingView(roles), context);
    expect(model.writers).toEqual(["ben", "cleo"]);
    expect(model.hasWritten).toBe(false);
  });

  it("treats every card as written once guessing starts", () => {
    const roles = [role("ana", "ben", 1, "Frida"), role("ben", "ana", 0, null)];
    const model = projectWhoAmIClient({ _tag: "Guessing", round: 1, roles, turn: 0 }, context);
    expect(model.writers).toEqual(["ana", "ben"]);
  });

  it("sorts roles and finds whose turn it is", () => {
    const roles = [role("ana", "ben", 1, "Frida"), role("ben", "ana", 0, null)];
    const model = projectWhoAmIClient({ _tag: "Guessing", round: 1, roles, turn: 0 }, context);
    expect(model.roles.map((entry) => entry.position)).toEqual([0, 1]);
    expect(model.turnRole?.createdTo).toBe("ana");
    expect(model.isMyTurn).toBe(true);
  });
});
