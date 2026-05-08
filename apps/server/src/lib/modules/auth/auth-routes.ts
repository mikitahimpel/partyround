import { Hono } from "hono";
import { Effect } from "effect";
import type { Env } from "../../../env";
import { AuthService } from "./auth-service";
import { runWithLayer } from "../../run-effect";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };

export const authRoutes = new Hono<HonoEnv>();

export const handleAuthRoute = async (c: any) => {
  const request = new Request(c.req.raw.url, c.req.raw);
  const response = await runWithLayer(
    Effect.flatMap(AuthService, (a) =>
      Effect.tryPromise({
        try: () => a.handler(request),
        catch: (e) => new Error(String(e)),
      }),
    ),
    c.get("layer"),
  );
  return new Response(response.body, response);
};

authRoutes.all("/*", handleAuthRoute);
