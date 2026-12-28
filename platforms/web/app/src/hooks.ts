import type { Reroute } from "@sveltejs/kit/hooks";
import { deLocalizeUrl } from "$lib/paraglide/runtime";

// Strip the locale prefix from incoming URLs so SvelteKit's file-based router
// only sees canonical paths (e.g. `/ru/app` -> `/app`). This is the SEO-safe
// pattern recommended by Paraglide for URL-prefix routing.
export const reroute: Reroute = ({ url }) => deLocalizeUrl(url).pathname;
