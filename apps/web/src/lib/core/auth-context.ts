import { getContext, setContext } from "svelte";

const AUTH_CTX = Symbol("auth-context");

export interface AuthContext {
  readonly user: {
    id: string;
    name: string;
    email: string | null;
    isGuest: boolean;
  } | null;
  readonly token: string | null;
  readonly login: (email: string, password: string) => Promise<void>;
  readonly signup: (name: string, email: string, password: string) => Promise<void>;
  readonly joinAsGuest: (displayName: string) => Promise<void>;
  readonly logout: () => Promise<void>;
}

export const setAuthContext = (ctx: AuthContext) => setContext(AUTH_CTX, ctx);
export const getAuthContext = (): AuthContext => getContext(AUTH_CTX);
