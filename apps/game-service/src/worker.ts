import {
  extractConnectionString,
  extractSessionToken,
  insertUserId,
} from "./common/url-utils";
import { GameDO } from "./game-do";
import { buildGetSession } from "./infra/auth-service";
import { buildValidateConnection } from "./infra/connection-validator";
import { buildLogger } from "./infra/logger";

export interface Env {
  GAME_DO: DurableObjectNamespace;
  COMMON_SERVER_URL: string;
}

export { GameDO };

const logger = buildLogger();

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    logger.info("Incoming request", { url: request.url, commonServerUrl: env.COMMON_SERVER_URL });
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/session/")) {
      logger.warn("Incorrect path", { path: url.pathname });
      return new Response("Not found", { status: 404 });
    }
    const session = await buildGetSession({
      commonServerUrl: env.COMMON_SERVER_URL,
    })(extractSessionToken(request.url));
    logger.info("Session received");
    if (session === null) {
      logger.error("Session not found");
      return new Response("Unauthorized", { status: 401 });
    }
    const connectionString = extractConnectionString(url.pathname);
    const validateConnection = buildValidateConnection({
      commonServerUrl: env.COMMON_SERVER_URL,
    });
    const response = await validateConnection(
      connectionString,
      extractSessionToken(request.url),
    );
    logger.info("Connection string validated");
    if (response.status !== 200) {
      logger.error("Connection string not found", { connectionString });
      return new Response("Unauthorized", { status: 401 });
    }
    const doId = env.GAME_DO.idFromName(connectionString);
    const doObj = env.GAME_DO.get(doId);
    const newUrl = new URL(request.url);
    insertUserId(newUrl, session.user.id);
    return doObj.fetch(new Request(newUrl, request));
  },
};
