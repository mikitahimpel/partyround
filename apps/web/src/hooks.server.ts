import { PUBLIC_ORIGINAL_COMMON_SERVER_URL } from "$env/static/public";
import { redirect, type Handle } from "@sveltejs/kit";

export const buildGetSession =
  ({ commonServerUrl }: { commonServerUrl: string }) =>
  (cookie: string) =>
    fetch(`${commonServerUrl}/api/auth/get-session`, {
      headers: {
        cookie,
      },
    }).then((response) => response.json() as Promise<{ user: { id: string } }>);

export const handle: Handle = async ({ event, resolve }) => {
  if (
    event.url.pathname.startsWith("/api") ||
    !event.url.pathname.startsWith("/app") ||
    ["ws", "wss"].includes(event.url.protocol)
  ) {
    const response = await resolve(event);
    return response;
  }
  const cookie = event.request.headers.get("cookie");
  if (cookie === null) {
    redirect(307, "/login");
  }
  const session = await buildGetSession({
    commonServerUrl: PUBLIC_ORIGINAL_COMMON_SERVER_URL,
  })(cookie);
  if (session === null) {
    redirect(307, "/login");
  }
  return resolve(event);
};
