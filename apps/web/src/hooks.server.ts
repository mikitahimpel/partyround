import { authClient } from "$lib/infra/auth";
import  { type Handle, redirect } from "@sveltejs/kit";

export const handle: Handle = async ({ event, resolve }) => {
  if (event.url.pathname.startsWith("/api")) {
    return resolve(event);
  }
  const session = await authClient.getSession();
  // if (event.url.pathname.startsWith("/app") && !session.data) {
    // redirect(303, "/login");
  // }
  return resolve(event);
};
