import { attributeFor, type ThemeAttribute, type ThemePreference } from "./theme-preference";

export const THEME_COOKIE = "partyround-theme";
export const THEME_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

// Game and dashboard screens are still drawn for the light theme only; they move onto
// the tokens with the screen polish that follows the game rewrite.
const LIGHT_ONLY_PREFIXES = ["/app", "/dev/"] as const;
const THEMED_DEV_PATHS = ["/dev/design"] as const;

function isThemedDevPath(pathname: string): boolean {
  return THEMED_DEV_PATHS.some((path) => pathname.startsWith(path));
}

export function isLightOnlyPath(canonicalPathname: string): boolean {
  if (isThemedDevPath(canonicalPathname)) {
    return false;
  }
  return LIGHT_ONLY_PREFIXES.some((prefix) => canonicalPathname.startsWith(prefix));
}

export function attributeForPath(
  canonicalPathname: string,
  preference: ThemePreference,
): ThemeAttribute | null {
  if (isLightOnlyPath(canonicalPathname)) {
    return "light";
  }
  return attributeFor(preference);
}

export function htmlThemeAttribute(attribute: ThemeAttribute | null): string {
  return attribute ? `data-theme="${attribute}"` : "";
}
