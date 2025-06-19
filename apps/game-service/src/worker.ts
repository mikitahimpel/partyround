import {
  extractGameId,
  extractSessionToken,
  insertUserId,
} from "./common/url-utils";
import { GameDO } from "./game-do";
import { buildGetSession } from "./infra/auth-service";

export interface Env {
  GAME_DO: DurableObjectNamespace;
  COMMON_SERVER_URL: string;
}

export { GameDO };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/session/")) {
      return new Response("Not found", { status: 404 });
    }
    const session = await buildGetSession({ baseUrl: env.COMMON_SERVER_URL })(
      extractSessionToken(request.url),
    );
    if (session === null) {
      return new Response("Unauthorized", { status: 401 });
    }
    const id = extractGameId(url.pathname);
    const doId = env.GAME_DO.idFromName(id);
    const doObj = env.GAME_DO.get(doId);
    const newUrl = new URL(request.url);
    insertUserId(newUrl, session.user.id);
    return doObj.fetch(new Request(newUrl, request));
  },
};
