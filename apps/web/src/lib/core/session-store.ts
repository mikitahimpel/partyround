import { getContext, setContext } from "svelte";
import { goto } from "$app/navigation";
import { page } from "$app/state";
import { getLocale, localizeHref, type Locale } from "$lib/paraglide/runtime";

const SESSION_CTX = Symbol("session-store");

export type SessionStore = {
  readonly getToken: () => string | null;
  readonly setToken: (token: string) => void;
  readonly getUserId: () => string | null;
  readonly setUserId: (userId: string) => void;
  readonly clear: () => void;
  readonly getLocale: () => Locale;
  readonly setLocale: (locale: Locale) => Promise<void>;
};

const getLocalStorage = (): Storage | null => {
  if (typeof localStorage === "undefined" || typeof localStorage.getItem !== "function") {
    return null;
  }
  return localStorage;
};

export function createSessionStore(): SessionStore {
  return {
    getToken: () => getLocalStorage()?.getItem("authToken") ?? null,
    setToken: (token) => getLocalStorage()?.setItem("authToken", token),
    getUserId: () => getLocalStorage()?.getItem("userId") ?? null,
    setUserId: (userId) => getLocalStorage()?.setItem("userId", userId),
    clear: () => {
      getLocalStorage()?.removeItem("authToken");
      getLocalStorage()?.removeItem("userId");
    },
    // Locale source of truth is the URL (via Paraglide's runtime, which reads
    // from `extractLocaleFromUrl`). The cookie is just a hint for the next
    // initial request.
    getLocale: () => getLocale(),
    setLocale: async (locale) => {
      const currentPath = page.url.pathname + page.url.search;
      const target = localizeHref(currentPath, { locale });
      await goto(target, { invalidateAll: true });
    },
  };
}

export const setSessionStore = (store: SessionStore) => setContext(SESSION_CTX, store);
export const getSessionStore = (): SessionStore => getContext(SESSION_CTX);
