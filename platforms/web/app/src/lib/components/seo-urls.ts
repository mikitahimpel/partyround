import { baseLocale, locales, localizeHref, type Locale } from "$lib/paraglide/runtime";

export interface SeoUrls {
  /** The page in its own language: canonical and og:url. */
  readonly canonical: string;
  /** The page in every language, for hreflang. */
  readonly alternates: ReadonlyArray<{ readonly locale: Locale; readonly href: string }>;
  readonly xDefault: string;
}

// The server answers "/ru/" with a redirect to "/ru", so a link must name the address without
// the slash; localizeHref("/") in Russian gives "/ru/".
const withoutTrailingSlash = (path: string) =>
  path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;

/** A page's absolute address in one language; `path` is de-localized. */
export const localizedUrl = (path: string, locale: Locale, origin: string) =>
  new URL(withoutTrailingSlash(localizeHref(path, { locale })), origin).toString();

/**
 * The addresses search engines and link previews get for a page. `path` is de-localized
 * ("/claude"); a Russian page is canonical at its own "/ru" address, never at the English one,
 * or search engines would drop it as a duplicate.
 */
export const seoUrls = (path: string, locale: Locale, origin: string): SeoUrls => ({
  canonical: localizedUrl(path, locale, origin),
  alternates: locales.map((each) => ({ locale: each, href: localizedUrl(path, each, origin) })),
  xDefault: localizedUrl(path, baseLocale, origin),
});
