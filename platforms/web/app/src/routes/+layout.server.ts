import { encodePreference, decodePreference, THEME_COOKIE } from "$lib/modules/theme";
import { ACCOUNT_EMAIL, GOOGLE_SIGN_IN, IMAGE_GENERATION } from "$app/env/private";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = ({ cookies }) => ({
  themePreference: encodePreference(decodePreference(cookies.get(THEME_COOKIE))),
  googleSignIn: GOOGLE_SIGN_IN === "on",
  accountEmail: ACCOUNT_EMAIL === "on",
  imageGeneration: IMAGE_GENERATION === "on",
});
