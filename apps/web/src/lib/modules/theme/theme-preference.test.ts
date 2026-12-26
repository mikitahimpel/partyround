import { describe, expect, it } from "vitest";
import {
  attributeFor,
  decodePreference,
  encodePreference,
  ThemeEvent,
  ThemePreference,
  transition,
} from "./theme-preference";
import { attributeForPath, htmlThemeAttribute, isLightOnlyPath } from "./theme-scope";

describe("theme preference", () => {
  it("decodes stored values and falls back to the system theme", () => {
    expect(decodePreference("dark")).toEqual(ThemePreference.Dark());
    expect(decodePreference("light")).toEqual(ThemePreference.Light());
    expect(decodePreference("system")).toEqual(ThemePreference.System());
    expect(decodePreference("sepia")).toEqual(ThemePreference.System());
    expect(decodePreference(undefined)).toEqual(ThemePreference.System());
  });

  it("round-trips through its stored form", () => {
    const preferences = [ThemePreference.System(), ThemePreference.Light(), ThemePreference.Dark()];
    for (const preference of preferences) {
      expect(decodePreference(encodePreference(preference))).toEqual(preference);
    }
  });

  it("leaves the attribute off for the system theme", () => {
    expect(attributeFor(ThemePreference.System())).toBeNull();
    expect(attributeFor(ThemePreference.Dark())).toBe("dark");
  });

  it("moves to the chosen or restored preference", () => {
    const chosen = transition(
      ThemePreference.System(),
      ThemeEvent.Chosen({ preference: ThemePreference.Dark() }),
    );
    expect(chosen).toEqual(ThemePreference.Dark());
    const restored = transition(chosen, ThemeEvent.Restored({ stored: "light" }));
    expect(restored).toEqual(ThemePreference.Light());
  });
});

describe("theme scope", () => {
  it("keeps app and game previews light", () => {
    expect(isLightOnlyPath("/app/dashboard")).toBe(true);
    expect(isLightOnlyPath("/dev/lobby")).toBe(true);
    expect(isLightOnlyPath("/dev/design")).toBe(false);
    expect(isLightOnlyPath("/login")).toBe(false);
  });

  it("applies the preference on public pages only", () => {
    expect(attributeForPath("/", ThemePreference.Dark())).toBe("dark");
    expect(attributeForPath("/app/dashboard", ThemePreference.Dark())).toBe("light");
    expect(htmlThemeAttribute(attributeForPath("/", ThemePreference.System()))).toBe("");
    expect(htmlThemeAttribute("dark")).toBe('data-theme="dark"');
  });
});
