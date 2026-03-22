import { Hono } from "hono";
import { Effect } from "effect";
import type { Env } from "../../../worker";
import { UserService } from "./user-service";
import { runWithLayer } from "../../run-effect";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };

export const userRoutes = new Hono<HonoEnv>();

userRoutes.get("/", async (c) => {
  const idsParam = c.req.query("ids");
  const ids = idsParam ? idsParam.split(",") : [];

  const result = await runWithLayer(
    Effect.gen(function* () {
      const users = yield* UserService;
      return yield* users.getByIds(ids);
    }),
    c.get("layer"),
  );

  return c.json(result);
});
