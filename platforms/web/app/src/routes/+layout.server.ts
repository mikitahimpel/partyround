import { encodePreference, decodePreference, THEME_COOKIE } from "$lib/modules/theme";
import { GOOGLE_SIGN_IN } from "$app/env/private";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = ({ cookies }) => ({
  themePreference: encodePreference(decodePreference(cookies.get(THEME_COOKIE))),
  googleSignIn: GOOGLE_SIGN_IN === "on",
});
