import { redirect, type Handle } from "@sveltejs/kit";

export const handle: Handle = async ({ event, resolve }) => {
  if (
    event.url.pathname.startsWith("/api") ||
    event.url.pathname.startsWith("/join") ||
    !event.url.pathname.startsWith("/app")
  ) {
    return resolve(event);
  }

  // TODO: Check session cookie for /app routes
  return resolve(event);
};
