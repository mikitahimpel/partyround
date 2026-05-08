import { redirect, type Handle } from "@sveltejs/kit";

type CloudflarePlatform = {
  env?: Record<string, unknown>;
};

const isGuestRoomPath = (pathname: string): boolean =>
  pathname.startsWith("/app/room/") && pathname !== "/app/room/create";

export const handle: Handle = async ({ event, resolve }) => {
  if (
    event.url.pathname.startsWith("/api") ||
    event.url.pathname.startsWith("/join") ||
    isGuestRoomPath(event.url.pathname) ||
    !event.url.pathname.startsWith("/app")
  ) {
    return resolve(event);
  }

  const sessionCookie = event.cookies.get("better-auth.session_token");

  if (!sessionCookie) {
    throw redirect(302, "/login");
  }

  const env = (event.platform as CloudflarePlatform | undefined)?.env;
  if (env?.DB) {
    const { app } = await import("@partyround/server");
    const validationUrl = new URL("/users/me", event.url);
    const validation = await app.fetch(
      new Request(validationUrl, { headers: event.request.headers }),
      env,
    );

    if (!validation.ok) {
      throw redirect(302, "/login");
    }
  }

  return resolve(event);
};
