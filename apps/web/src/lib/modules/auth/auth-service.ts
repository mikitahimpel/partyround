import { goto } from "$app/navigation";
import { Option, Schema } from "effect";
import type { ApiClient, SessionStore } from "$lib/core";
import { normalizeAuthRedirect } from "./auth-intent";

const AuthResponse = Schema.Struct({
  user: Schema.Struct({ id: Schema.String }),
  token: Schema.optional(Schema.String),
});
type AuthResponse = typeof AuthResponse.Type;

const decodeAuthResponse = Schema.decodeUnknownOption(AuthResponse);

const readAuthResponse = (body: unknown): AuthResponse =>
  Option.getOrThrowWith(decodeAuthResponse(body), () => new Error("Authentication failed"));

type AuthNavigationOptions = {
  redirectTo?: string | null;
};

function storeAuthSession(sessionStore: SessionStore, body: unknown): void {
  const data = readAuthResponse(body);
  sessionStore.setUserId(data.user.id);
  if (data.token) sessionStore.setToken(data.token);
}

export async function login(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  email: string,
  password: string,
  options: AuthNavigationOptions = {},
): Promise<void> {
  const data = await apiClient.postAuth("/auth/sign-in/email", { email, password });
  storeAuthSession(sessionStore, data);
  await goto(normalizeAuthRedirect(options.redirectTo));
}

export async function signup(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  name: string,
  email: string,
  password: string,
  options: AuthNavigationOptions = {},
): Promise<void> {
  const data = await apiClient.postAuth("/auth/sign-up/email", { name, email, password });
  storeAuthSession(sessionStore, data);
  await goto(normalizeAuthRedirect(options.redirectTo));
}

export async function logout(apiClient: ApiClient, sessionStore: SessionStore): Promise<void> {
  await apiClient.postAuth("/auth/sign-out", {});
  sessionStore.clear();
  await goto("/");
}
