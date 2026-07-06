import { Hono } from "hono";
import { Effect } from "effect";
import type { Env } from "../../../env";
import { UserService, type UserInfo } from "./user-service";
import { requireAuth } from "../../core";
import { runWithLayerForHono } from "../../run-effect";

type HonoEnv = { Bindings: Env; Variables: { layer: any } };

export const userRoutes = new Hono<HonoEnv>();

const redactUserForRequester = (user: UserInfo, requesterId: string): UserInfo => ({
  ...user,
  email: user.id === requesterId ? user.email : null,
});

export const handleCurrentUser = async (c: any) =>
  runWithLayerForHono(c, requireAuth(c.req.raw.headers), c.get("layer"));

export const handleGetUsers = async (c: any) => {
  const idsParam = c.req.query("ids");
  const ids = idsParam
    ? idsParam
        .split(",")
        .map((id: string) => id.trim())
        .filter(Boolean)
    : [];

  return runWithLayerForHono(
    c,
    Effect.gen(function* () {
      const requester = yield* requireAuth(c.req.raw.headers);
      const users = yield* UserService;
      const foundUsers = yield* users.getByIds(ids);
      return foundUsers.map((user) => redactUserForRequester(user, requester.id));
    }),
    c.get("layer"),
  );
};

userRoutes.get("/me", handleCurrentUser);
userRoutes.get("/", handleGetUsers);
