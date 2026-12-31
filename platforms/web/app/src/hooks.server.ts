import { redirect } from "@sveltejs/kit";
import {
  sequence,
  type CaughtError,
  type Handle,
  type HandleServerError,
} from "@sveltejs/kit/hooks";
import { getBetterAuthSessionCookie } from "$lib/core/auth-cookie";
import { isCookieLocalePath } from "$lib/core/locale-href";
import { fetchApi } from "$lib/server/api-proxy";
import { canonicalUrlOf } from "$lib/server/canonical-host";
import { paraglideMiddleware } from "$lib/paraglide/server";
import { buildAuthPageHref, normalizeAuthRedirect } from "$lib/modules/auth/intent";
import { isSessionEnded, signedOAuthQuery } from "$lib/modules/auth";
import { handleTheme } from "$lib/modules/theme/theme-hook";
import {
  baseLocale,
  cookieMaxAge,
  cookieName,
  deLocalizeUrl,
  extractLocaleFromRequest,
  extractLocaleFromUrl,
  isLocale,
  localizeHref,
} from "$lib/paraglide/runtime";

export const GENERIC_ERROR_MESSAGE = "Something went wrong";
const isLocalDev = import.meta.env.DEV;

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' ws: wss:",
  "font-src 'self' data:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "img-src 'self' data: blob: https:",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
].join("; ");

export const SECURITY_RESPONSE_HEADERS = {
  "content-security-policy": CONTENT_SECURITY_POLICY,
  "permissions-policy":
    "camera=(), display-capture=(), geolocation=(), microphone=(), payment=(), usb=()",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
} as const;

export const addSecurityResponseHeaders = (
  response: Response,
  requestUrl: URL,
  localDev = isLocalDev,
): Response => {
  // A WebSocket upgrade response cannot be reconstructed with the standard
  // Response constructor, and document security headers do not apply to it.
  if (response.status === 101) return response;

  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_RESPONSE_HEADERS)) {
    headers.set(name, value);
  }
  if (!localDev && requestUrl.protocol === "https:") {
    headers.set("strict-transport-security", "max-age=31536000");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

const isGuestRoomPath = (pathname: string): boolean =>
  pathname.startsWith("/app/room/") && pathname !== "/app/room/create";

const getCanonicalUrl = (url: URL): URL => deLocalizeUrl(url);

// A /ru address names its language; an unprefixed app address takes the one in the cookie, so a
// host who chose Russian inside the app signs in on the Russian login page.
const authRedirectLocale = (request: Request, url: URL) => {
  const fromUrl = extractLocaleFromUrl(url) ?? baseLocale;
  return fromUrl === baseLocale ? extractLocaleFromRequest(request) : fromUrl;
};

const getAuthRedirectPath = (request: Request, url: URL): string => {
  const canonicalUrl = getCanonicalUrl(url);
  const locale = authRedirectLocale(request, url);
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
// in `app.html` for the active locale. The `reroute` hook already de-localizes
// paths, so the original request is resolved.
const handleParaglide: Handle = ({ event, resolve }) =>
  paraglideMiddleware(event.request, ({ locale }) => {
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

const handleSecurityHeaders: Handle = async ({ event, resolve }) =>
  addSecurityResponseHeaders(await resolve(event), event.url);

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
    throw redirect(302, getAuthRedirectPath(event.request, event.url));
  }

  const validation = await fetchApi("/users/me", event.request);

  if (validation && !validation.ok) {
    throw redirect(302, getAuthRedirectPath(event.request, event.url));
  }

  return resolve(event);
};

const SIGNED_OUT_PAGES = new Set(["/login", "/signup"]);

/**
 * Someone already signed in who opens the sign-in or sign-up page (from the landing's "Sign in",
 * a bookmark) goes straight to the app. An OAuth authorization in progress and a "session ended"
 * notice keep the page, since both need it.
 */
const handleSignedInAuthPages: Handle = async ({ event, resolve }) => {
  const canonicalPathname = getCanonicalUrl(event.url).pathname;
  if (!SIGNED_OUT_PAGES.has(canonicalPathname)) return resolve(event);
  if (signedOAuthQuery(event.url) !== undefined) return resolve(event);
  if (isSessionEnded(event.url.searchParams)) return resolve(event);
  if (!getBetterAuthSessionCookie(event.cookies)) return resolve(event);

  const validation = await fetchApi("/users/me", event.request);
  if (!validation?.ok) return resolve(event);

  throw redirect(302, normalizeAuthRedirect(event.url.searchParams.get("redirectTo")));
};

// The app and the screens a room link opens read their language from the cookie, and their own
// links carry no prefix. A prefixed address such as /ru/app/room/ABC would leave the user on a
// path the app does not recognise as its own, so it becomes the plain address with the language
// kept in the cookie.
const TEMPORARY_REDIRECT = 302;

export const cookieLocaleRedirect = (url: URL): Response | undefined => {
  const locale = extractLocaleFromUrl(url);
  if (locale === undefined || locale === baseLocale) return undefined;
  const canonical = deLocalizeUrl(url);
  if (!isCookieLocalePath(canonical.pathname)) return undefined;
  const headers = new Headers({
    location: `${canonical.pathname}${canonical.search}${canonical.hash}`,
    "set-cookie": `${cookieName}=${locale}; Path=/; Max-Age=${cookieMaxAge}; SameSite=Lax`,
  });
  return new Response(null, { status: TEMPORARY_REDIRECT, headers });
};

const handleCookieLocalePaths: Handle = ({ event, resolve }) =>
  cookieLocaleRedirect(event.url) ?? resolve(event);

/** The language a visitor chose before, from the cookie the language menu writes. */
const chosenLocale = (cookies: string | null): string | undefined => {
  const match = (cookies ?? "").match(new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`));
  return match?.[1];
};

// A guest keeps the language they chose: a public page asked for without a prefix opens at its
// prefixed address when the cookie names another language (`/` becomes `/ru`). A prefixed
// address always wins, and a first visit with no cookie is left alone. Browsers send the
// cookie; crawlers don't, so indexed addresses stay as they are.
export const rememberedLocaleRedirect = (
  url: URL,
  cookies: string | null,
): Response | undefined => {
  const chosen = chosenLocale(cookies);
  if (chosen === undefined || chosen === baseLocale) return undefined;
  if (!isLocale(chosen)) return undefined;
  if (isCookieLocalePath(url.pathname)) return undefined;
  if (extractLocaleFromUrl(url) !== baseLocale) return undefined;
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/dev")) return undefined;
  const localized = localizeHref(`${url.pathname}${url.search}${url.hash}`, { locale: chosen });
  // The Russian home page is `/ru`, not `/ru/`.
  const location = localized.replace(/^(\/[^/?#]+)\/(?=$|[?#])/, "$1");
  return new Response(null, { status: TEMPORARY_REDIRECT, headers: { location } });
};

/**
 * A first visit that lands on a prefixed page (`/ru/...`) with no language chosen yet keeps that
 * language, so the room and join screens it leads to, which read the cookie, speak it too.
 */
export const firstVisitLocaleCookie = (url: URL, cookies: string | null): string | undefined => {
  if (chosenLocale(cookies) !== undefined) return undefined;
  const locale = extractLocaleFromUrl(url);
  if (locale === undefined || locale === baseLocale) return undefined;
  return `${cookieName}=${locale}; Path=/; Max-Age=${cookieMaxAge}; SameSite=Lax`;
};

const handleRememberedLocale: Handle = async ({ event, resolve }) => {
  const cookies = event.request.headers.get("cookie");
  const redirect = rememberedLocaleRedirect(event.url, cookies);
  if (redirect !== undefined) return redirect;
  const response = await resolve(event);
  const firstVisit = firstVisitLocaleCookie(event.url, cookies);
  if (firstVisit !== undefined) response.headers.append("set-cookie", firstVisit);
  return response;
};

const PERMANENT_REDIRECT = 301;

const handleCanonicalHost: Handle = ({ event, resolve }) => {
  const canonical = canonicalUrlOf(event.url);
  if (canonical === undefined) return resolve(event);
  return new Response(null, {
    status: PERMANENT_REDIRECT,
    headers: { location: canonical.href },
  });
};

export const handle: Handle = sequence(
  handleCanonicalHost,
  handleSecurityHeaders,
  handleDevPreviewRoutes,
  handleCookieLocalePaths,
  handleRememberedLocale,
  handleParaglide,
  handleTheme,
  handleSignedInAuthPages,
  handleAuth,
);

const UNEXPECTED_ERROR = { status: 500, message: "Internal Error" } as const;

const describeCaughtError = (caught: CaughtError): { status: number; message: string } =>
  caught.kind === "unknown" ? UNEXPECTED_ERROR : caught.error;

export const handleError: HandleServerError = (caught) => {
  const { error, event } = caught;
  const { status, message } = describeCaughtError(caught);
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
