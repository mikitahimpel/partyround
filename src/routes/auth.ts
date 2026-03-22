import { Hono } from "hono"
import { Effect } from "effect"
import type { Env } from "../worker.js"
import { AuthService } from "../services/auth-service.js"
import { runWithLayer } from "../lib/run-effect.js"

type HonoEnv = { Bindings: Env; Variables: { layer: any } }

export const authRoutes = new Hono<HonoEnv>()

authRoutes.all("/*", async (c) => {
  return runWithLayer(
    Effect.flatMap(AuthService, (a) =>
      Effect.tryPromise({
        try: () => a.handler(c.req.raw),
        catch: (e) => new Error(String(e)),
      }),
    ),
    c.get("layer"),
  )
})
