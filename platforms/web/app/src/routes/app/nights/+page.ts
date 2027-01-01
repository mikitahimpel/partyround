import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

// Game nights became rooms with their games queued: each saved night is a room on the
// dashboard now, so the nights' old addresses lead there.
export const load: PageLoad = () => {
  redirect(308, "/app/dashboard");
};
