import { os } from "@orpc/server";
import { Game, Player } from "@who-am-i/core";
import { Logger } from "../core/infra";
import { ReactiveEndpointsHandler } from "./reactive-endpoint";

type Context = {
  userId: string;
  storage: DurableObjectStorage;
  logger: Logger;
  reactiveEndpointsHandler: ReactiveEndpointsHandler<AppReactiveEndpoints>;
};

export type AppReactiveEndpoints = {
  "game-updated": Game;
  "player-added": Player;
  "player-updated": Player;
};

export const o = os.$context<Context>();

export const publicProcedure = o.use(async ({ next, context, path }) => {
  context.logger.info("Request received", { path });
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
