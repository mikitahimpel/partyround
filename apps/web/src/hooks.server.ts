import { redirect, type Handle, type HandleServerError } from "@sveltejs/kit";
import { sequence } from "@sveltejs/kit/hooks";
import { getBetterAuthSessionCookie } from "$lib/core/auth-cookie";
import { paraglideMiddleware } from "$lib/paraglide/server";

type CloudflarePlatform = {
  env?: {
    API_WORKER?: Fetcher;
  };
};

const isGuestRoomPath = (pathname: string): boolean =>
  pathname.startsWith("/app/room/") && pathname !== "/app/room/create";

// Paraglide locale handler: detects locale from URL/cookie, runs the rest of
// the request inside AsyncLocalStorage so `getLocale()` resolves correctly in
// load functions and components, and swaps the `%paraglide.lang%` placeholder
// in `app.html` for the active locale.
const handleParaglide: Handle = ({ event, resolve }) =>
  paraglideMiddleware(event.request, ({ request, locale }) => {
    event.request = request;
    return resolve(event, {
      transformPageChunk: ({ html }) => html.replace("%paraglide.lang%", locale),
    });
  });

const handleAuth: Handle = async ({ event, resolve }) => {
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

export const handle: Handle = sequence(handleParaglide, handleAuth);

// Surface the actual SSR error via response headers + body so we can debug
// the production-only 500 on /app/room/[code] without `wrangler tail`. Remove
// once the underlying bug is identified.
export const handleError: HandleServerError = ({ error, event, status, message }) => {
  const err = error as { message?: string; stack?: string; name?: string } | undefined;
  const detail = {
    status,
    message,
    path: event.url.pathname,
    name: err?.name,
    errorMessage: err?.message,
    stack: err?.stack?.split("\n").slice(0, 8).join(" | "),
  };
  console.error("[ssr-error]", JSON.stringify(detail));
  return {
    message: `[diag] ${err?.name ?? "Error"}: ${err?.message ?? message} :: ${err?.stack?.split("\n").slice(0, 6).join(" || ") ?? ""}`,
  };
};
