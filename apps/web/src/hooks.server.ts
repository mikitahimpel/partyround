import { redirect, type Handle } from "@sveltejs/kit";

export const handle: Handle = async ({ event, resolve }) => {
  if (
    event.url.pathname.startsWith("/api") ||
    event.url.pathname.startsWith("/join") ||
    !event.url.pathname.startsWith("/app")
  ) {
    return resolve(event);
  }

  const token =
    event.cookies.get("token") ??
    event.request.headers.get("Authorization")?.replace("Bearer ", "") ??
    null;

  if (!token) {
    throw redirect(302, "/login");
  }

  return resolve(event);
};
