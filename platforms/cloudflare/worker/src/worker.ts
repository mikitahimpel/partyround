import type { Env } from "./env";
import { handleWorkerRequest } from "./lib/runtime/worker-edge";
import { McpDO } from "./mcp-do";
import { RoomDO } from "./room-do";

export { McpDO, McpDO as MCP_DO, RoomDO, RoomDO as ROOM_DO };

export default {
  fetch(request: Request, env: Env) {
    return handleWorkerRequest(request, env);
  },
};
