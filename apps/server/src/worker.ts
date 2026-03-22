import { app } from "./app"
import { RoomDO } from "./lib/modules/game/room-do"

export { RoomDO }

export interface Env {
  DB: D1Database
  ROOM_DO: DurableObjectNamespace
  IMAGES: R2Bucket
  ANTHROPIC_API_KEY: string
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return app.fetch(request, env, ctx)
  },
}
