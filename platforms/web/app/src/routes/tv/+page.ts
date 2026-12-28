import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

// The short address a TV shows to type by hand; the code, if any, rides along.
export const load: PageLoad = ({ url }) => {
  redirect(307, `/app/link-tv${url.search}`);
};
