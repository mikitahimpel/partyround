import { getLocale, localizeHref, type Locale } from "$lib/paraglide/runtime";

// The app and the screens a room link opens read their language from the cookie (see
// paraglide.config.js) and carry no prefix; public pages carry theirs in the address.
const COOKIE_LOCALE_PATH = /^\/(?:app|join|display|tv)(?:[/?#]|$)/;

export const isCookieLocalePath = (path: string): boolean => COOKIE_LOCALE_PATH.test(path);

/**
 * A link in the reader's language: `/ru/login` from a Russian page, `/login` from an English
 * one. App and room addresses stay plain, since the cookie already holds the language there.
 */
export const localeHref = (path: string, locale: Locale = getLocale()): string =>
  isCookieLocalePath(path) ? path : localizeHref(path, { locale });
