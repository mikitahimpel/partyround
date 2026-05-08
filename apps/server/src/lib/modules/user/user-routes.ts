import { Hono } from "hono";
import { Effect } from "effect";
import type { Env } from "../../../env";
import { UserService } from "./user-service";
import { requireAuth } from "../../core";
import { runWithLayerForHono } from "../../run-effect";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };

export const userRoutes = new Hono<HonoEnv>();

export const handleCurrentUser = async (c: any) =>
  runWithLayerForHono(c, requireAuth(c.req.raw.headers), c.get("layer"));

export const handleGetUsers = async (c: any) => {
  const idsParam = c.req.query("ids");
  const ids = idsParam ? idsParam.split(",") : [];

  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      const users = yield* UserService;
      return yield* users.getByIds(ids);
    }),
    c.get("layer"),
  );
};

userRoutes.get("/me", handleCurrentUser);
userRoutes.get("/", handleGetUsers);
