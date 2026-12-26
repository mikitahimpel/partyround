import { Data, Result, Schema } from "effect";

export type ThemePreference = Data.TaggedEnum<{
  System: {};
  Light: {};
  Dark: {};
}>;

export const ThemePreference = Data.taggedEnum<ThemePreference>();

export type ThemeEvent = Data.TaggedEnum<{
  Chosen: { readonly preference: ThemePreference };
  Restored: { readonly stored: string | undefined };
}>;

export const ThemeEvent = Data.taggedEnum<ThemeEvent>();

export type ThemeAttribute = "light" | "dark";

const StoredPreference = Schema.Literals(["system", "light", "dark"]);
type StoredPreference = typeof StoredPreference.Type;

const decodeStoredPreference = Schema.decodeUnknownResult(StoredPreference);

const system = ThemePreference.System();

const preferenceByStored: Record<StoredPreference, ThemePreference> = {
  system,
  light: ThemePreference.Light(),
  dark: ThemePreference.Dark(),
};

export function decodePreference(stored: unknown): ThemePreference {
  const decoded = decodeStoredPreference(stored);
  return Result.isSuccess(decoded) ? preferenceByStored[decoded.success] : system;
}

export function encodePreference(preference: ThemePreference): StoredPreference {
  return ThemePreference.$match(preference, {
    System: () => "system" as const,
    Light: () => "light" as const,
    Dark: () => "dark" as const,
  });
}

// No attribute lets the tokens follow `prefers-color-scheme`.
export function attributeFor(preference: ThemePreference): ThemeAttribute | null {
  return ThemePreference.$match(preference, {
    System: () => null,
    Light: () => "light" as const,
    Dark: () => "dark" as const,
  });
}

export function transition(_state: ThemePreference, event: ThemeEvent): ThemePreference {
  return ThemeEvent.$match(event, {
    Chosen: ({ preference }) => preference,
    Restored: ({ stored }) => decodePreference(stored),
  });
}
