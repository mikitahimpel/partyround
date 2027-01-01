import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

// A room is made with its name and its games queued inside it, not as a night.
export const load: PageLoad = () => {
  redirect(308, "/app/room/create");
};
