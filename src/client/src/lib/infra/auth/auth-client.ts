import { PUBLIC_COMMON_SERVER_URL } from "$env/static/public";
import { createAuthClient } from "better-auth/svelte";

export const authClient = createAuthClient({
  baseURL: `${PUBLIC_COMMON_SERVER_URL}/api/auth`,
});
