import { getContext, setContext } from "svelte";
import {
  attributeFor,
  encodePreference,
  ThemeEvent,
  ThemePreference,
  transition,
} from "./theme-preference";
import { THEME_COOKIE, THEME_COOKIE_MAX_AGE_SECONDS } from "./theme-attribute";

const THEME_CTX = Symbol("theme-store");

export type ThemeStore = {
  readonly preference: () => ThemePreference;
  readonly dispatch: (event: ThemeEvent) => void;
};

function writeCookie(preference: ThemePreference) {
  const value = encodePreference(preference);
  const maxAge = `Max-Age=${THEME_COOKIE_MAX_AGE_SECONDS}`;
  document.cookie = `${THEME_COOKIE}=${value}; Path=/; ${maxAge}; SameSite=Lax`;
}

function setDocumentAttribute(preference: ThemePreference) {
  const attribute = attributeFor(preference);
  if (attribute) {
    document.documentElement.dataset.theme = attribute;
    return;
  }
  delete document.documentElement.dataset.theme;
}

export function createThemeStore(initial: ThemePreference): ThemeStore {
  let preference = $state<ThemePreference>(initial);

  function dispatch(event: ThemeEvent) {
    preference = transition(preference, event);
    if (typeof document === "undefined") {
      return;
    }
    writeCookie(preference);
    setDocumentAttribute(preference);
  }

  return {
    preference: () => preference,
    dispatch,
  };
}

export function setThemeStore(store: ThemeStore) {
  setContext(THEME_CTX, store);
}

export function getThemeStore(): ThemeStore {
  return getContext<ThemeStore>(THEME_CTX);
}

export { ThemePreference };
