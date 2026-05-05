import { getContext, setContext } from "svelte";

const SESSION_CTX = Symbol("session-store");

export type SessionStore = {
  readonly getToken: () => string | null;
  readonly setToken: (token: string) => void;
  readonly getUserId: () => string | null;
  readonly setUserId: (userId: string) => void;
  readonly clear: () => void;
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
  };
}

export const setSessionStore = (store: SessionStore) => setContext(SESSION_CTX, store);
export const getSessionStore = (): SessionStore => getContext(SESSION_CTX);
