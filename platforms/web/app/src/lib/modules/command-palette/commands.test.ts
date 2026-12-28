import { describe, expect, test } from "vitest";
import { paletteSections } from "./commands";

const commandIds = (guest: boolean) =>
  paletteSections({ guest }).flatMap((section) => section.commands.map((command) => command.id));

describe("palette commands", () => {
  test("an account gets every command", () => {
    expect(commandIds(false)).toEqual(
      expect.arrayContaining(["create-room", "new-who-am-i", "new-quiz", "dashboard", "join-room"]),
    );
  });

  test("a guest can join a room, go home and theme the app, but not create or list rooms", () => {
    const ids = commandIds(true);
    expect(ids).toEqual(expect.arrayContaining(["join-room", "home", "theme-dark"]));
    for (const accountOnly of ["create-room", "new-who-am-i", "new-quiz", "dashboard"]) {
      expect(ids).not.toContain(accountOnly);
    }
    expect(paletteSections({ guest: true }).every((section) => section.commands.length > 0)).toBe(
      true,
    );
  });
});
