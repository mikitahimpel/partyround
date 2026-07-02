import { app } from "./app";
import { RoomDO } from "./room-do";
import type { Env } from "./env";

export { RoomDO, RoomDO as ROOM_DO };

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return app.fetch(request, env, ctx);
  },
};
