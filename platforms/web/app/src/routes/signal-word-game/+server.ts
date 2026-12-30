import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { baseLocale, extractLocaleFromUrl, localizeHref } from "$lib/paraglide/runtime";

// Signal was replaced by Board. Its page moves permanently to Board's, in the same language, so
// links and search results that still point here land on the game that took its place.
const BOARD_PAGE = "/category-quiz-game";
const MOVED_PERMANENTLY = 301;

export const GET: RequestHandler = ({ url }) => {
  const locale = extractLocaleFromUrl(url) ?? baseLocale;
  redirect(MOVED_PERMANENTLY, localizeHref(BOARD_PAGE, { locale }));
};
