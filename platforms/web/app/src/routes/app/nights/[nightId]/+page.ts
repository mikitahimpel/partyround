import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

// A saved game night is a room with its games queued now, listed on the dashboard.
export const load: PageLoad = () => {
  redirect(308, "/app/dashboard");
};
