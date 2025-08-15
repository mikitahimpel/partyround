import {
  extractConnectionString,
  extractSessionToken,
  insertUserId,
} from "./common/url-utils";
import { GameDO } from "./game-do";
import { buildLogger } from "./infra/logger";

export interface Env {
  GAME_DO: DurableObjectNamespace;
  COMMON_SERVICE: {
    validateConnection: (connectionString: string) => Promise<boolean>;
    getSession: (sessionToken: string) => Promise<{ user: { id: string } }>;
  };
}

export { GameDO };

const logger = buildLogger();

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    logger.info("Incoming request", { url: request.url });
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/session/")) {
      logger.warn("Incorrect path", { path: url.pathname });
      return new Response("Not found", { status: 404 });
    }
    const session = await env.COMMON_SERVICE.getSession(
      extractSessionToken(request.url),
    );
    logger.info("Session received");
    if (session === null) {
      logger.error("Session not found");
      return new Response("Unauthorized", { status: 401 });
    }
    const connectionString = extractConnectionString(url.pathname);
    const isValid =
      await env.COMMON_SERVICE.validateConnection(connectionString);
    if (!isValid) {
      logger.error("Connection string not found", { connectionString });
      return new Response("Unauthorized", { status: 401 });
    }
    const doId = env.GAME_DO.idFromName(connectionString);
    const doObj = env.GAME_DO.get(doId);
    const newUrl = new URL(request.url);
    insertUserId(newUrl, session.user.id);
    const forwardedRequest = new Request(newUrl.toString(), {
      method: request.method,
      headers: request.headers,
    });
    return doObj.fetch(forwardedRequest);
  },
};
