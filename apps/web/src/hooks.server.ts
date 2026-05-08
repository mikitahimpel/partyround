import { redirect, type Handle } from "@sveltejs/kit";
import { getBetterAuthSessionCookie } from "$lib/core/auth-cookie";

type CloudflarePlatform = {
  env?: {
    API_WORKER?: Fetcher;
  };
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

  const sessionCookie = getBetterAuthSessionCookie(event.cookies);

  if (!sessionCookie) {
    throw redirect(302, "/login");
  }

  const apiWorker = (event.platform as CloudflarePlatform | undefined)?.env?.API_WORKER;
  if (apiWorker) {
    const validationUrl = new URL("/users/me", event.url);
    const validation = await apiWorker.fetch(
      new Request(validationUrl, { headers: event.request.headers }),
    );

    if (!validation.ok) {
      throw redirect(302, "/login");
    }
  }

  return resolve(event);
};
