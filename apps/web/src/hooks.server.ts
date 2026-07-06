import { redirect, type Handle, type HandleServerError } from "@sveltejs/kit";
import { sequence } from "@sveltejs/kit/hooks";
import { getBetterAuthSessionCookie } from "$lib/core/auth-cookie";
import { fetchApi } from "$lib/server/api-proxy";
import { paraglideMiddleware } from "$lib/paraglide/server";
import { buildAuthPageHref } from "$lib/modules/auth/intent";
import {
  baseLocale,
  deLocalizeUrl,
  extractLocaleFromUrl,
  localizeHref,
} from "$lib/paraglide/runtime";

export const GENERIC_ERROR_MESSAGE = "Something went wrong";
const isLocalDev = import.meta.env.DEV;

const isGuestRoomPath = (pathname: string): boolean =>
  pathname.startsWith("/app/room/") && pathname !== "/app/room/create";

const getCanonicalUrl = (url: URL): URL => deLocalizeUrl(url);

const getAuthRedirectPath = (url: URL): string => {
  const canonicalUrl = getCanonicalUrl(url);
  const locale = extractLocaleFromUrl(url) ?? baseLocale;
  const loginPath = localizeHref("/login", { locale });
  return buildAuthPageHref(
    loginPath,
    `${canonicalUrl.pathname}${canonicalUrl.search}${canonicalUrl.hash}`,
  );
};

export const isDevPreviewPath = (pathname: string): boolean =>
  /^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?dev(?:\/|$)/.test(pathname);

export const shouldBlockDevPreviewPath = (pathname: string, localDev = isLocalDev): boolean =>
  !localDev && isDevPreviewPath(pathname);

const toErrorLike = (
  error: unknown,
): { message?: string; stack?: string; name?: string } | undefined =>
  error && typeof error === "object"
    ? (error as { message?: string; stack?: string; name?: string })
    : undefined;

export const formatClientErrorMessage = (
  error: unknown,
  fallbackMessage: string,
  includeDiagnostics = isLocalDev,
): string => {
  if (!includeDiagnostics) {
    return GENERIC_ERROR_MESSAGE;
  }

  const err = toErrorLike(error);
  const stackPreview = err?.stack?.split("\n").slice(0, 6).join(" || ");

  return `[diag] ${err?.name ?? "Error"}: ${err?.message ?? fallbackMessage}${
    stackPreview ? ` :: ${stackPreview}` : ""
  }`;
};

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

const handleDevPreviewRoutes: Handle = ({ event, resolve }) => {
  if (shouldBlockDevPreviewPath(event.url.pathname)) {
    return new Response("Not found", {
      status: 404,
      headers: {
        "content-type": "text/plain;charset=UTF-8",
      },
    });
  }

  return resolve(event);
};

const handleAuth: Handle = async ({ event, resolve }) => {
  const canonicalPathname = getCanonicalUrl(event.url).pathname;

  if (
    canonicalPathname.startsWith("/api") ||
    canonicalPathname.startsWith("/join") ||
    isGuestRoomPath(canonicalPathname) ||
    !canonicalPathname.startsWith("/app")
  ) {
    return resolve(event);
  }

  const sessionCookie = getBetterAuthSessionCookie(event.cookies);

  if (!sessionCookie) {
    throw redirect(302, getAuthRedirectPath(event.url));
  }

  const validation = await fetchApi(event.platform, "/users/me", event.request);

  if (validation && !validation.ok) {
    throw redirect(302, getAuthRedirectPath(event.url));
  }

  return resolve(event);
};

export const handle: Handle = sequence(handleDevPreviewRoutes, handleParaglide, handleAuth);

export const handleError: HandleServerError = ({ error, event, status, message }) => {
  const err = toErrorLike(error);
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
    message: formatClientErrorMessage(error, message),
  };
};
