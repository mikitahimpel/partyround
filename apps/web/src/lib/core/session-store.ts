import { getContext, setContext } from "svelte";

const SESSION_CTX = Symbol("session-store");

export type SessionStore = {
  readonly getToken: () => string | null;
  readonly setToken: (token: string) => void;
  readonly getUserId: () => string | null;
  readonly setUserId: (userId: string) => void;
  readonly clear: () => void;
};

export function createSessionStore(): SessionStore {
  return {
    getToken: () => localStorage.getItem("authToken"),
    setToken: (token) => localStorage.setItem("authToken", token),
    getUserId: () => localStorage.getItem("userId"),
    setUserId: (userId) => localStorage.setItem("userId", userId),
    clear: () => {
      localStorage.removeItem("authToken");
      localStorage.removeItem("userId");
    },
  };
}

export const setSessionStore = (store: SessionStore) => setContext(SESSION_CTX, store);
export const getSessionStore = (): SessionStore => getContext(SESSION_CTX);
