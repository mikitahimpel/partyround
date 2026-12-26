import { describe, expect, it } from "vitest";
import {
  attributeFor,
  decodePreference,
  encodePreference,
  ThemeEvent,
  ThemePreference,
  transition,
} from "./theme-preference";
import { htmlThemeAttribute } from "./theme-attribute";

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

describe("theme attribute", () => {
  it("renders the attribute only for an explicit theme", () => {
    expect(htmlThemeAttribute(attributeFor(ThemePreference.System()))).toBe("");
    expect(htmlThemeAttribute(attributeFor(ThemePreference.Dark()))).toBe('data-theme="dark"');
  });
});
