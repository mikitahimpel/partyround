import { onError, os } from "@orpc/server";
import type { Game, Player, Role } from "@who-am-i/core";
import type { Logger } from "../logger";
import type { ReactiveEndpointsHandler } from "./reactive-endpoint";
import type { CoreDatabase } from "../db";

type Context = {
  userId: string;
  storage: DurableObjectStorage;
  db: CoreDatabase;
  logger: Logger;
  reactiveEndpointsHandler: ReactiveEndpointsHandler<AppReactiveEndpoints>;
};

export type AppReactiveEndpoints = {
  "game-updated": Game;
  "player-added": Player;
  "player-updated": Player;
  "role-updated": Role;
  "all-roles-updated": Role[];
};

export const o = os.$context<Context>();

export const publicProcedure = o
  .use(
    onError((error, { path, context }) => {
      console.error(error);
      context.logger.error("Error", { error: error.message, path: path.join("/") });
    }),
  )
  .use(async ({ next, context, path }) => {
    context.logger.info("Request received", { path: path.join("/") });
    const result = await next();
    context.logger.info("Request completed");
    return result;
  });

export const protectedProcedure = publicProcedure.use(
  async ({ next, context }) => {
    const result = await next({
      context: {
        user: { id: context.userId },
      },
    });
    return result;
  },
);
