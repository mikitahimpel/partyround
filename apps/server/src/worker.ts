import { app } from "./app";
import { RoomDO } from "./room-do";

export { RoomDO };

export type Env = {
  DB: D1Database;
  ROOM_DO: DurableObjectNamespace;
  IMAGES: R2Bucket;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  ANTHROPIC_API_KEY?: string;
  GOOGLE_AI_API_KEY?: string;
};

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return app.fetch(request, env, ctx);
  },
};
