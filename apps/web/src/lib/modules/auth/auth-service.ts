import { goto } from "$app/navigation";
import type { ApiClient, SessionStore } from "$lib/core";
import { normalizeAuthRedirect } from "./auth-intent";

type AuthResponse = {
  user?: { id: string };
  token?: string;
};

type AuthNavigationOptions = {
  redirectTo?: string | null;
};

function storeAuthSession(sessionStore: SessionStore, data: AuthResponse): void {
  if (!data.user?.id) throw new Error("Authentication failed");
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
  const data = await apiClient.post<AuthResponse>("/auth/sign-in/email", { email, password });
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
  const data = await apiClient.post<AuthResponse>("/auth/sign-up/email", { name, email, password });
  storeAuthSession(sessionStore, data);
  await goto(normalizeAuthRedirect(options.redirectTo));
}

export async function logout(apiClient: ApiClient, sessionStore: SessionStore): Promise<void> {
  await apiClient.post("/auth/sign-out", {});
  sessionStore.clear();
  await goto("/");
}
