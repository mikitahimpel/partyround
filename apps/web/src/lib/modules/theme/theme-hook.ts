import type { Handle } from "@sveltejs/kit/hooks";
import { deLocalizeUrl } from "$lib/paraglide/runtime";
import { decodePreference } from "./theme-preference";
import { attributeForPath, htmlThemeAttribute, THEME_COOKIE } from "./theme-scope";

const THEME_PLACEHOLDER = "%partyround.theme%";

// Rendering the theme on the server keeps the first paint in the chosen theme.
export const handleTheme: Handle = ({ event, resolve }) => {
  const preference = decodePreference(event.cookies.get(THEME_COOKIE));
  const pathname = deLocalizeUrl(event.url).pathname;
  const attribute = htmlThemeAttribute(attributeForPath(pathname, preference));
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace(THEME_PLACEHOLDER, attribute),
  });
};
