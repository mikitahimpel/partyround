import { redirectSignedInVisitor } from "$lib/server/signed-in-redirect";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async (event) => {
  await redirectSignedInVisitor(event);
};
