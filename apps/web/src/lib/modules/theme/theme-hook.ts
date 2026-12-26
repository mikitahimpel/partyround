import type { Handle } from "@sveltejs/kit/hooks";
import { attributeFor, decodePreference } from "./theme-preference";
import { htmlThemeAttribute, THEME_COOKIE } from "./theme-attribute";

const THEME_PLACEHOLDER = "%partyround.theme%";

// Rendering the theme on the server keeps the first paint in the chosen theme.
export const handleTheme: Handle = ({ event, resolve }) => {
  const preference = decodePreference(event.cookies.get(THEME_COOKIE));
  const attribute = htmlThemeAttribute(attributeFor(preference));
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace(THEME_PLACEHOLDER, attribute),
  });
};
