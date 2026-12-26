import { getContext, setContext } from "svelte";
import { encodePreference, ThemeEvent, ThemePreference, transition } from "./theme-preference";
import { attributeForPath, THEME_COOKIE, THEME_COOKIE_MAX_AGE_SECONDS } from "./theme-scope";

const THEME_CTX = Symbol("theme-store");

export type ThemeStore = {
  readonly preference: () => ThemePreference;
  readonly dispatch: (event: ThemeEvent) => void;
  readonly apply: (canonicalPathname: string) => void;
};

function writeCookie(preference: ThemePreference) {
  const value = encodePreference(preference);
  const maxAge = `Max-Age=${THEME_COOKIE_MAX_AGE_SECONDS}`;
  document.cookie = `${THEME_COOKIE}=${value}; Path=/; ${maxAge}; SameSite=Lax`;
}

function setDocumentAttribute(canonicalPathname: string, preference: ThemePreference) {
  const attribute = attributeForPath(canonicalPathname, preference);
  if (attribute) {
    document.documentElement.dataset.theme = attribute;
    return;
  }
  delete document.documentElement.dataset.theme;
}

export function createThemeStore(initial: ThemePreference): ThemeStore {
  let preference = $state<ThemePreference>(initial);
  let lastPathname: string | null = null;

  function apply(canonicalPathname: string) {
    lastPathname = canonicalPathname;
    setDocumentAttribute(canonicalPathname, preference);
  }

  function dispatch(event: ThemeEvent) {
    preference = transition(preference, event);
    if (typeof document === "undefined") {
      return;
    }
    writeCookie(preference);
    if (lastPathname !== null) {
      setDocumentAttribute(lastPathname, preference);
    }
  }

  return {
    preference: () => preference,
    dispatch,
    apply,
  };
}

export function setThemeStore(store: ThemeStore) {
  setContext(THEME_CTX, store);
}

export function getThemeStore(): ThemeStore {
  return getContext<ThemeStore>(THEME_CTX);
}

export { ThemePreference };
