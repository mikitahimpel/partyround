import { goto } from "$app/navigation";
import type { ApiClient } from "$lib/core/api-client";
import type { SessionStore } from "$lib/core/session-store";

interface AuthResponse {
  token?: string;
  user?: { id: string };
}

export async function login(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  email: string,
  password: string,
): Promise<void> {
  const data = await apiClient.post<AuthResponse>("/api/auth/sign-in/email", { email, password });
  if (data.token) {
    sessionStore.setToken(data.token);
    if (data.user?.id) sessionStore.setUserId(data.user.id);
  }
  await goto("/app/dashboard");
}

export async function signup(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  name: string,
  email: string,
  password: string,
): Promise<void> {
  const data = await apiClient.post<AuthResponse>("/api/auth/sign-up/email", {
    name,
    email,
    password,
  });
  if (data.token) {
    sessionStore.setToken(data.token);
    if (data.user?.id) sessionStore.setUserId(data.user.id);
  }
  await goto("/app/dashboard");
}

export async function logout(sessionStore: SessionStore): Promise<void> {
  sessionStore.clear();
  await goto("/");
}
