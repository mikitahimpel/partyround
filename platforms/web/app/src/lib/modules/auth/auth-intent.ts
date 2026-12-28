const AUTH_REDIRECT_BASE = "https://partyround.local";

export const AUTH_REDIRECT_PARAM = "redirectTo";
export const DEFAULT_AUTH_REDIRECT = "/app/dashboard";

export type AuthIntent = "default" | "dashboard" | "create-room";

function isAppPath(pathname: string): boolean {
  return pathname === "/app" || pathname.startsWith("/app/");
}

export function parseAuthRedirect(redirectTo: string | null | undefined): string | null {
  const value = redirectTo?.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || /%5c/i.test(value)) return null;

  try {
    const target = new URL(value, AUTH_REDIRECT_BASE);
    if (target.origin !== AUTH_REDIRECT_BASE || !isAppPath(target.pathname)) return null;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}

export function normalizeAuthRedirect(redirectTo: string | null | undefined): string {
  return parseAuthRedirect(redirectTo) ?? DEFAULT_AUTH_REDIRECT;
}

export function getAuthIntent(redirectTo: string | null | undefined): AuthIntent {
  const target = parseAuthRedirect(redirectTo);
  if (!target) return "default";

  const { pathname } = new URL(target, AUTH_REDIRECT_BASE);
  if (pathname === "/app/room/create") return "create-room";
  if (pathname === "/app" || pathname === "/app/dashboard") return "dashboard";
  return "default";
}

export function buildAuthPageHref(pathname: string, redirectTo: string | null | undefined): string {
  const target = parseAuthRedirect(redirectTo);
  if (!target) return pathname;

  const params = new URLSearchParams({ [AUTH_REDIRECT_PARAM]: target });
  return `${pathname}?${params.toString()}`;
}
