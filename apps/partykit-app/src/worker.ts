import { GameDO } from "./game-do";

export interface Env {
  GAME_DO: DurableObjectNamespace;
}

export { GameDO };

export default {
  async fetch(
    request: Request,
    env: Env,
  ): Promise<Response> {
    const url = new URL(request.url);

    // Route to the appropriate Durable Object
    if (url.pathname.startsWith("/session/")) {
      const id = url.pathname.split("/")[2];
      const doId = env.GAME_DO.idFromName(id);
      const doObj = env.GAME_DO.get(doId);
      return doObj.fetch(request);
    }

    return new Response("Not found", { status: 404 });
  },
};
