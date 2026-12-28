import { describe, expect, it } from "vitest";
import { detectPlatform, isModShortcut, shortcutLabels } from "./shortcut.ts";

describe("shortcut", () => {
  it("detects Apple platforms", () => {
    expect(detectPlatform("MacIntel")).toBe("apple");
    expect(detectPlatform("iPhone")).toBe("apple");
    expect(detectPlatform("Win32")).toBe("other");
  });

  it("labels modifiers per platform", () => {
    expect(shortcutLabels(["mod", "k"], "apple")).toEqual(["⌘", "K"]);
    expect(shortcutLabels(["mod", "shift", "n"], "other")).toEqual(["Ctrl", "Shift", "N"]);
    expect(shortcutLabels(["enter"], "other")).toEqual(["↵"]);
  });

  it("matches mod shortcuts with the platform's modifier", () => {
    const commandK = new KeyboardEvent("keydown", { key: "k", metaKey: true });
    const controlK = new KeyboardEvent("keydown", { key: "K", ctrlKey: true });
    expect(isModShortcut(commandK, "k", "apple")).toBe(true);
    expect(isModShortcut(controlK, "k", "apple")).toBe(false);
    expect(isModShortcut(controlK, "k", "other")).toBe(true);
  });
});
