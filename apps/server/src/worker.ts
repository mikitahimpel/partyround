import type { Env } from "./env";
import { handleWorkerRequest } from "./lib/runtime/worker-edge";
import { RoomDO } from "./room-do";

export { RoomDO, RoomDO as ROOM_DO };

export default {
  fetch(request: Request, env: Env) {
    return handleWorkerRequest(request, env);
  },
};
