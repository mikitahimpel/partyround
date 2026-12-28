import type { ThemeAttribute } from "./theme-preference";

export const THEME_COOKIE = "partyround-theme";
export const THEME_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function htmlThemeAttribute(attribute: ThemeAttribute | null): string {
  return attribute ? `data-theme="${attribute}"` : "";
}
