import { encodePreference, decodePreference, THEME_COOKIE } from "$lib/modules/theme";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = ({ cookies }) => ({
  themePreference: encodePreference(decodePreference(cookies.get(THEME_COOKIE))),
});
