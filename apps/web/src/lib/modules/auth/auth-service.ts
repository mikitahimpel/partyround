import { goto } from "$app/navigation";
import type { ApiClient, SessionStore } from "$lib/core";

type AuthResponse = {
  user?: { id: string };
};

export async function login(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  email: string,
  password: string,
): Promise<void> {
  const data = await apiClient.post<AuthResponse>("/auth/sign-in/email", { email, password });
  if (data.user?.id) sessionStore.setUserId(data.user.id);
  await goto("/app/dashboard");
}

export async function signup(
  apiClient: ApiClient,
  sessionStore: SessionStore,
  name: string,
  email: string,
  password: string,
): Promise<void> {
  const data = await apiClient.post<AuthResponse>("/auth/sign-up/email", { name, email, password });
  if (data.user?.id) sessionStore.setUserId(data.user.id);
  await goto("/app/dashboard");
}

export async function logout(apiClient: ApiClient, sessionStore: SessionStore): Promise<void> {
  await apiClient.post("/auth/sign-out", {});
  sessionStore.clear();
  await goto("/");
}
